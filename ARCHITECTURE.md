# Architecture & Codebase Reference

A complete guide to how every piece of the Patient Onboarding Agent works and connects together.

---

## Table of Contents

- [High-Level Overview](#high-level-overview)
- [End-to-End Data Flow](#end-to-end-data-flow)
- [Conversation Phases](#conversation-phases)
- [Backend (Python / FastAPI)](#backend-python--fastapi)
  - [app/config.py](#appconfigpy)
  - [app/main.py](#appmainpy)
  - [app/core/prompts.py](#appcorepromptspy)
  - [app/models/patient.py](#appmodelspatientpy)
  - [app/schema/types.py](#appschematypespy)
  - [app/schema/mutation.py](#appschemamutationpy)
  - [app/schema/query.py](#appschemaquerypy)
  - [app/schema/subscription.py](#appschemasubscriptionpy)
  - [app/services/form_state.py](#appservicesform_statepy)
  - [app/services/conversation.py](#appservicesconversationpy)
  - [app/services/llm.py](#appservicesllmpy)
  - [test_flow.py](#test_flowpy)
- [Frontend (TypeScript / Next.js)](#frontend-typescript--nextjs)
  - [src/app/layout.tsx](#srcapplayouttsx)
  - [src/app/page.tsx](#srcapppagetsx)
  - [src/hooks/use-patient-form-logic.ts](#srchooksuse-patient-form-logicts)
  - [src/hooks/use-agent.ts](#srchooksuse-agentts)
  - [src/hooks/use-tts.ts](#srchooksuse-ttsts)
  - [src/hooks/use-speech.ts](#srchooksuse-speechts)
  - [src/hooks/use-vad.ts](#srchooksuse-vadts)
  - [src/components/form/patient-form.tsx](#srccomponentsformpatient-formtsx)
  - [src/components/ui/conversation-bar.tsx](#srccomponentsuiconversation-bartsx)
  - [src/components/ui/live-waveform.tsx](#srccomponentsuilive-waveformtsx)
  - [src/components/voice/conversation-panel.tsx](#srccomponentsvoiceconversation-paneltsx)
  - [src/components/voice/voice-controls.tsx](#srccomponentsvoicevoice-controlstsx)
  - [src/lib/graphql/client.ts](#srclibgraphqlclientts)
  - [src/lib/graphql/operations.ts](#srclibgraphqloperationsts)
  - [src/lib/apollo-provider.tsx](#srclibapollo-providertsx)
  - [src/lib/schema.ts](#srclibschemats)
  - [src/lib/utils.ts](#srclibutils)
- [How the Pieces Connect](#how-the-pieces-connect)

---

## High-Level Overview

This is a **voice-first patient registration app**. Instead of manually filling out a form, patients talk to an AI assistant that asks questions conversationally and fills in the form automatically.

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│                                                             │
│  ┌──────────────┐    ┌──────────────────────────────────┐   │
│  │              │    │          Conversation             │   │
│  │  Patient     │    │  ┌────────────────────────────┐   │   │
│  │  Form        │    │  │    Chat Messages            │   │   │
│  │              │    │  │    (ConversationPanel)       │   │   │
│  │  (auto-fills │    │  └────────────────────────────┘   │   │
│  │   as patient │    │  ┌────────────────────────────┐   │   │
│  │   talks)     │    │  │  Mic + Waveform + Send      │   │   │
│  │              │    │  │  (ConversationBar)           │   │   │
│  └──────────────┘    │  └────────────────────────────┘   │   │
│         ▲            └──────────────┬───────────────────┘   │
│         │ real-time                 │ voice/text             │
│         │ form updates              ▼                        │
│         │            ┌──────────────────────┐                │
│         │            │  usePatientFormLogic  │                │
│         │            │  (useForm + useAgent  │                │
│         │            │   + useTTS)           │                │
│         │            └──────────┬───────────┘                │
│         │                       │ GraphQL                    │
└─────────┼───────────────────────┼────────────────────────────┘
          │                       │
          │  WebSocket            │  HTTP
          │  (subscriptions)      │  (mutations/queries)
          │                       │
┌─────────┼───────────────────────┼────────────────────────────┐
│         │          BACKEND      │                            │
│         │                       ▼                            │
│         │         ┌─────────────────────────┐                │
│         │         │   GraphQL Schema         │                │
│         │         │   (Query, Mutation,       │                │
│         │         │    Subscription)          │                │
│         │         └────────────┬────────────┘                │
│         │                      │                             │
│         │                      ▼                             │
│         │         ┌─────────────────────────┐                │
│         │         │   Conversation Service   │                │
│         │         │   (orchestrates flow)     │                │
│         │         └──────┬──────────┬───────┘                │
│         │                │          │                         │
│         │                ▼          ▼                         │
│         │    ┌───────────────┐  ┌──────────────┐             │
│         └────│  Form State   │  │  LLM Service │             │
│              │  (in-memory   │  │  (Gemini /   │             │
│              │   + pub/sub)  │  │   Groq)      │             │
│              └───────────────┘  └──────────────┘             │
│                                                              │
│         ┌─────────────────────────┐                          │
│         │  /transcribe endpoint   │ ← audio from mic         │
│         │  (Groq Whisper STT)     │                          │
│         └─────────────────────────┘                          │
└──────────────────────────────────────────────────────────────┘
```

**Tech stack:**
- **Frontend:** Next.js 16, React 19, Apollo Client, TailwindCSS
- **Backend:** FastAPI, Strawberry GraphQL, Pydantic
- **AI:** Google Gemini (primary), Groq Llama (fallback)
- **Speech-to-text:** Groq Whisper
- **Text-to-speech:** Browser Web Speech API

---

## End-to-End Data Flow

Here's what happens when a patient says something, from start to finish:

```
1. Patient speaks into mic
       │
       ▼
2. ConversationBar records audio via MediaRecorder
       │
       ▼
3. Audio blob sent to POST /transcribe
       │
       ▼
4. Backend forwards audio to Groq Whisper API
       │
       ▼
5. Transcribed text returned to frontend
       │
       ▼
6. Frontend calls sendMessage GraphQL mutation with the text
       │
       ▼
7. Backend's process_user_message() receives it
       │
       ├──► Saves user message to chat history
       │
       ├──► Sends chat history + form state + phase to AI (get_agent_response)
       │        │
       │        ├──► AI returns JSON: { response, extracted_fields, phase }
       │        │
       │        └──► e.g. { response: "Thanks John!", extracted_fields: { first_name: "John" }, phase: "contact_info" }
       │
       ├──► Updates form fields in memory (form_state.update_form_fields)
       │
       ├──► Publishes each field change to WebSocket subscribers (form_state.publish_update)
       │        │
       │        └──► Frontend receives via onFormUpdate subscription ──► auto-fills form input
       │
       ├──► Updates conversation phase
       │
       └──► Returns agent reply + updates to frontend
                │
                ▼
8. Frontend shows agent reply in chat + speaks it via TTS
```

---

## Conversation Phases

The AI walks the patient through these steps in order:

| Phase | What Gets Collected |
|-------|-------------------|
| `greeting` | Whether filling for self or someone else (`is_proxy`) |
| `proxy_info` | Guardian's name, relationship, phone (only if proxy) |
| `personal_info` | First name, last name, date of birth, gender |
| `contact_info` | Phone number, email |
| `address` | Street, city, state, zip code |
| `insurance` | Whether insured, provider, policy #, group # |
| `medical` | Reason for visit, allergies, medications, pre-existing conditions |
| `emergency_contact` | Emergency contact name, relationship, phone |
| `summary` | Reads back all info, asks for confirmation |

The AI decides when to advance to the next phase based on what's been collected.

---

## Backend (Python / FastAPI)

### app/config.py

Loads environment variables from `.env`. No functions — just constants.

| Variable | Purpose |
|----------|---------|
| `GEMINI_API_KEY` | API key for Google Gemini (primary AI) |
| `GROQ_API_KEY` | API key for Groq (speech-to-text + fallback AI) |
| `LLM_PROVIDER` | Which AI to use: `"gemini"`, `"groq"`, or `"auto"` |
| `FRONTEND_URL` | Frontend origin for CORS (default `http://localhost:3000`) |

---

### app/main.py

The FastAPI application entry point. Sets up the server, CORS, and routes.

| Function | What It Does |
|----------|-------------|
| `transcribe(file)` | Receives an audio file (webm) from the frontend's mic recording, sends it to Groq's Whisper API for speech-to-text, and returns the transcribed text. This is a REST endpoint (`POST /transcribe`), not GraphQL, because file uploads are simpler over REST. |
| `health()` | Returns `{"status": "ok"}`. Used by the test script and monitoring to check if the server is alive. |

Also mounts the **GraphQL router** at `/graphql` with WebSocket support for subscriptions.

---

### app/core/prompts.py

Contains a single constant: `SYSTEM_PROMPT`. This is the instruction set given to the AI telling it how to behave. It has two dynamic placeholders:

- `{form_state}` — gets replaced with the current form data as JSON, so the AI knows what's already been filled in.
- `{phase}` — gets replaced with the current conversation step, so the AI knows what to ask next.

The prompt tells the AI to reply with **structured JSON** containing:
- `response` — the conversational reply to show the patient
- `extracted_fields` — any new form fields pulled from the patient's words
- `phase` — the current or next conversation phase

---

### app/models/patient.py

Pydantic data models — the Python-side "shape" of the data.

| Class | What It Holds |
|-------|-------------|
| `PatientForm` | All 25 registration fields (name, phone, address, insurance, medical, emergency contact, proxy info). Every field starts as an empty string or `None`. |
| `ConversationMessage` | A single chat message with a `role` ("user" or "agent") and `content` (the text). |
| `SessionData` | Everything about one registration session: a unique `session_id`, the `form` (PatientForm), the `conversation` history (list of messages), and the current `phase`. |

---

### app/schema/types.py

Strawberry GraphQL type definitions — these tell the frontend what shape data will arrive in. They mirror the Pydantic models but are decorated for GraphQL.

| Type | Purpose |
|------|---------|
| `PatientFormType` | All 25 form fields exposed to GraphQL |
| `FormUpdateType` | A single field change: `{ field: "first_name", value: "John" }` |
| `SessionResponse` | Returned when starting a session: `{ session_id, message }` |
| `AgentResponse` | Returned after sending a message: `{ message, updates[], phase }` |
| `ConversationMessageType` | A chat message: `{ role, content }` |

---

### app/schema/mutation.py

GraphQL mutations — actions that **change** data.

| Mutation | What It Does | When It's Called |
|----------|-------------|-----------------|
| `start_session()` | Creates a new session (empty form + greeting message). Returns the session ID and welcome message. | When the patient first clicks the mic button or picks a poll option. |
| `send_message(session_id, text)` | Takes the patient's text, runs it through the AI, extracts form fields, updates the form, and returns the AI's reply + any field updates. | Every time the patient says or types something. |
| `update_field(session_id, field, value)` | Manually updates a single form field. Keeps the backend in sync when the patient types directly into a form input. | When the patient clicks into a form field, types a value, and clicks away (on blur). |

---

### app/schema/query.py

GraphQL queries — **read-only** data fetches.

| Query | What It Does | When It's Called |
|-------|-------------|-----------------|
| `form_state(session_id)` | Returns all current form field values for a session. | By the test script to display the final form state. |
| `conversation(session_id)` | Returns the full chat history for a session. | Could be used to reload a conversation (not currently used by the frontend). |

---

### app/schema/subscription.py

GraphQL subscriptions — **real-time** data pushed over WebSocket.

| Subscription | What It Does | When It's Used |
|-------------|-------------|----------------|
| `on_form_update(session_id)` | Opens a persistent WebSocket connection. Whenever the AI extracts a new field from the conversation, this pushes `{ field, value }` to the frontend instantly. The frontend's `useAgent` hook listens on this and calls `setValue()` to update the form input in real time. | Active for the entire duration of a session. |

The subscription works via a **pub/sub system** in `form_state.py`: the frontend subscribes to a queue, and `publish_update()` pushes to all queues for that session.

---

### app/services/form_state.py

In-memory session storage + a pub/sub system for real-time form updates. All data lives in Python dictionaries — no database. If the server restarts, all sessions are lost.

| Function | What It Does |
|----------|-------------|
| `create_session()` | Generates a random 8-character session ID, creates an empty `SessionData`, stores it in `_sessions`, and initializes an empty subscriber list. |
| `get_session(session_id)` | Looks up a session by ID. Returns `None` if not found. |
| `update_form_fields(session_id, fields)` | Takes a dict like `{"first_name": "John", "phone": "555-1234"}` and sets those fields on the session's `PatientForm`. |
| `add_message(session_id, role, content)` | Appends a `ConversationMessage` to the session's chat history. |
| `set_phase(session_id, phase)` | Updates which conversation step the session is on (e.g. `"personal_info"` to `"contact_info"`). |
| `subscribe(session_id)` | Creates a new `asyncio.Queue` and adds it to the subscriber list for this session. The GraphQL subscription reads from this queue. |
| `unsubscribe(session_id, queue)` | Removes a queue from the subscriber list (called when the WebSocket disconnects). |
| `publish_update(session_id, field_name, value)` | Pushes a `{ field, value }` dict to every subscribed queue for this session. This is what triggers real-time form updates on the frontend. |

**Data stores:**
- `_sessions: dict[str, SessionData]` — all active sessions
- `_subscribers: dict[str, list[asyncio.Queue]]` — WebSocket listeners per session

---

### app/services/conversation.py

The orchestration layer — coordinates between the form state, the AI, and the GraphQL schema.

| Function | What It Does |
|----------|-------------|
| `start_new_session()` | Creates a session via `form_state.create_session()`, saves a canned greeting message, and returns `{ session_id, message }`. |
| `process_user_message(session_id, text)` | The main conversation handler. This is where everything comes together: (1) saves the user's message, (2) builds the chat history, (3) calls the AI via `get_agent_response()`, (4) updates form fields with whatever the AI extracted, (5) publishes each update to WebSocket subscribers, (6) advances the phase, (7) saves the AI's reply, and (8) returns everything to the GraphQL mutation. |

---

### app/services/llm.py

Handles all AI provider communication. Supports two providers with automatic fallback.

| Function | What It Does |
|----------|-------------|
| `_call_gemini(model, contents, system)` | Makes a single API call to Google Gemini. Sends the conversation as Gemini-format `Content` objects and requests JSON output. |
| `_try_gemini(contents, system)` | Tries to get a response from Gemini. Attempts `gemini-2.0-flash` first, falls back to `gemini-2.0-flash-lite`. If rate-limited (429), waits 3 seconds and retries once per model. Returns `None` if all attempts fail. |
| `_try_groq(messages, system)` | Tries to get a response from Groq's Llama model via their OpenAI-compatible API. Used as a fallback when Gemini is unavailable. |
| `get_agent_response(user_text, conversation_history, form_state, phase)` | The main entry point — the "brain" of the app. (1) Injects current form state and phase into the system prompt, (2) formats the conversation for both Gemini and Groq, (3) tries the configured provider (or auto: Gemini first, Groq fallback), (4) parses the AI's JSON response into `{ response, extracted_fields, phase }`, (5) returns a polite fallback if everything fails. |

**Provider selection** (`LLM_PROVIDER` env var):
- `"gemini"` — only try Gemini
- `"groq"` — only try Groq
- `"auto"` (default) — try Gemini first, fall back to Groq

---

### test_flow.py

A terminal-based end-to-end test script that simulates full patient conversations.

| Function | What It Does |
|----------|-------------|
| `gql(query, variables)` | Sends a GraphQL query/mutation to the backend via HTTP and returns the response data. Exits on errors. |
| `print_agent(msg)` | Prints an agent message in blue. |
| `print_user(msg)` | Prints a user message in green. |
| `print_updates(updates)` | Prints extracted form field changes in yellow. |
| `print_form(session_id)` | Fetches and displays the current form state, only showing fields that have been filled in. |
| `send(session_id, text, pause)` | Simulates a patient saying something — prints it, waits briefly, sends it via `sendMessage` mutation, and prints the AI's response + updates. |
| `run_scenario(name, messages)` | Runs a complete test conversation: starts a session, sends each message in order, and shows the final form. |
| `main()` | The entry point. Checks if the backend is alive, lets you pick a scenario (self-registration, proxy, or both), and runs it. |

**Test scenarios:**
- `SCENARIO_SELF` — A patient registering themselves (includes a mid-conversation correction: "Wait, actually my zip code is 78702")
- `SCENARIO_PROXY` — A parent registering their child

---

## Frontend (TypeScript / Next.js)

### src/app/layout.tsx

The root layout that wraps every page.

| Export | What It Does |
|--------|-------------|
| `RootLayout({ children })` | Sets up Google fonts (Geist Sans + Mono), page metadata (title, description), and wraps everything in `ApolloWrapper` so all components can make GraphQL queries. |

---

### src/app/page.tsx

The main (and only) page. A pure layout component — all logic lives in `usePatientFormLogic`.

| Export | What It Does |
|--------|-------------|
| `Home()` | Calls `usePatientFormLogic()` to get all state and handlers, then renders the page layout: a header with session status, the `PatientForm` on the left (45%), and the chat panel with `ConversationPanel` + `ConversationBar` on the right (55%). |

---

### src/hooks/use-patient-form-logic.ts

The single hook that wires together all form-related logic. This is the "glue" between the UI components and the backend.

| Export | What It Does |
|--------|-------------|
| `usePatientFormLogic()` | Combines three hooks into one: (1) `useForm` — sets up react-hook-form with validation, (2) `useAgent` — connects to the backend for sessions/messages/field sync, (3) `useTTS` — enables text-to-speech. Also defines `handleQuickReply` for the poll buttons. Returns grouped objects: `form` (register/watch/getValues), `agent` (sessionId/messages/phase/etc.), `tts` (speak/cancel), and `handleQuickReply`. |

---

### src/hooks/use-agent.ts

The core backend communication hook. Manages the full session lifecycle.

| Function/Export | What It Does |
|----------------|-------------|
| `FIELD_MAP` | Maps backend field names (snake_case) to frontend form field names. Currently identical, but provides a layer for future divergence. |
| `applyUpdate(update, setValue)` | Takes a `{ field, value }` update from the backend and applies it to the react-hook-form. Converts `"true"`/`"false"` strings to actual booleans for checkbox-like fields (`has_insurance`, `is_proxy`). |
| `useAgent(setValue)` | The main hook. Manages: **State:** `sessionId`, `messages[]`, `isProcessing`, `phase`. **GraphQL mutations:** `startSessionMutation`, `sendMessageMutation`, `updateFieldMutation`. **Subscription:** Listens on `ON_FORM_UPDATE` WebSocket — when the AI extracts a field, instantly updates the form on screen. **Callbacks:** `startSession(silent?)` — creates a session, optionally hiding the greeting. `sendMessage(text)` — sends patient text to the AI, updates chat and form. `updateField(field, value)` — syncs manual form edits to the backend. |

---

### src/hooks/use-tts.ts

Text-to-speech using the browser's built-in `SpeechSynthesis` API.

| Export | What It Does |
|--------|-------------|
| `useTTS()` | Returns: `isSpeaking` (boolean), `speak(text)` (says text out loud, cancels any ongoing speech first), `cancel()` (immediately stops speaking). The AI's replies are spoken aloud via `speak()`. When the user starts talking, `cancel()` is called to stop the AI mid-sentence. |

---

### src/hooks/use-speech.ts

Records audio from the microphone and sends it to the backend for transcription.

| Export | What It Does |
|--------|-------------|
| `useSpeech(onResult)` | Opens the mic via `getUserMedia`, records audio chunks via `MediaRecorder`, and when stopped: assembles the chunks into a blob, sends it to `POST /transcribe`, and calls `onResult(text)` with the transcribed text. Returns: `isListening`, `transcript`, `startListening()`, `stopListening()`. Note: This hook is not currently used by the main UI — `ConversationBar` handles recording internally. It serves as an alternative/standalone recording hook. |

---

### src/hooks/use-vad.ts

Voice Activity Detection — detects when the user starts talking.

| Export | What It Does |
|--------|-------------|
| `useVAD({ enabled, threshold, onSpeechDetected })` | When `enabled` is true, opens the mic and continuously monitors the volume (RMS level). If the volume exceeds `threshold`, fires `onSpeechDetected()` once and stops monitoring. Used by `ConversationBar` to detect when the user interrupts the AI — if the AI is speaking and the user starts talking, it cancels the speech and starts recording. |

---

### src/components/form/patient-form.tsx

Pure UI component — renders all form fields. Contains no logic of its own.

| Function | What It Does |
|----------|-------------|
| `Field({ label, name, register, onBlurSync })` | A single labeled input. Uses react-hook-form's `register` for value tracking. On blur (when the user clicks away), syncs the value back to the backend via `onBlurSync` so manual edits are saved. |
| `Section({ title, children })` | A visual group of fields with a title header (e.g. "Personal Information"). Renders children in a 2-column grid. |
| `PatientForm({ register, watch, getValues, phase, onFieldEdit })` | The complete registration form. Watches `is_proxy` and `has_insurance` to conditionally show/hide sections (proxy details only if filling for someone else, insurance fields only if insured). Shows the current phase as a badge. Sections: Guardian/Proxy, Personal, Contact, Address, Insurance, Medical, Emergency Contact. |

---

### src/components/ui/conversation-bar.tsx

The voice input bar at the bottom of the chat panel. This is the most complex frontend component — it manages the full recording lifecycle.

| Function | What It Does |
|----------|-------------|
| `transcribeAndSend(blob)` | Takes a recorded audio blob, sends it to `POST /transcribe` for speech-to-text, then sends the text to the AI via `onSendText`, and speaks the AI's reply via `onSpeakResponse`. Skips blobs under 1KB (too short to be real speech). |
| `startRecording()` | Cancels any ongoing TTS, opens the mic via `getUserMedia`, creates a `MediaRecorder`, and starts collecting audio chunks. When recording stops, assembles the blob and calls `transcribeAndSend`. |
| `handleInterrupt()` | Called by `useVAD` when the user's voice is detected while the AI is speaking. Cancels the AI's speech and starts recording the user's input. |
| `handleMicClick()` | The mic button handler. If disconnected: creates a session, speaks the greeting, and starts recording. If already connected (ready state): just starts recording. |
| `handleSendClick()` | The send button handler (appears during recording). Stops the `MediaRecorder`, which triggers `onstop` → `transcribeAndSend`. |

**Agent states:** `disconnected` → `connecting` → `ready` ↔ `recording` → `processing` → `ready`

---

### src/components/ui/live-waveform.tsx

A canvas-based audio visualization component.

| Export | What It Does |
|--------|-------------|
| `LiveWaveform({ active, processing, ... })` | Draws animated bars on a canvas. Three modes: **Active** (recording) — bars react to live mic input via `AnalyserNode` frequency data. **Processing** — bars show a smooth pulsing wave animation while the AI is thinking. **Idle** — bars fade out to nothing. Supports two display modes: `"static"` (bars mirrored from center) and `"scrolling"` (bars scroll right to left). Handles canvas resizing, high-DPI displays, and edge fading. |

---

### src/components/voice/conversation-panel.tsx

The chat message display area.

| Function | What It Does |
|----------|-------------|
| `TypingIndicator()` | Three bouncing dots shown when the AI is thinking. |
| `ConversationPanel({ messages, isProcessing, onQuickReply })` | Renders the full chat UI: (1) A welcome message, (2) A poll with "Myself" and "Someone else" buttons — clicking one starts a session and sends the choice as the first message, (3) All conversation messages — user messages right-aligned in white, agent messages left-aligned in dark, (4) A typing indicator when the AI is processing. Auto-scrolls to the bottom on new messages. |

---

### src/components/voice/voice-controls.tsx

An alternative input component (not used in the current main UI — the `ConversationBar` is used instead).

| Export | What It Does |
|--------|-------------|
| `VoiceControls({ ... })` | Provides a text input field with a Send button, plus a mic toggle button. Simpler than `ConversationBar` — no waveform, no VAD, no inline transcription. Could be used as a fallback or for accessibility. |

---

### src/lib/graphql/client.ts

Sets up the Apollo GraphQL client with a smart routing link.

| Export | What It Does |
|--------|-------------|
| `client` | An `ApolloClient` instance configured with: **HTTP link** for regular queries and mutations (goes to `http://localhost:8000/graphql`). **WebSocket link** for subscriptions (goes to `ws://localhost:8000/graphql`). A **split link** that automatically routes subscriptions through WebSocket and everything else through HTTP. The WebSocket link is only created in the browser (not during server-side rendering). |

---

### src/lib/graphql/operations.ts

All GraphQL operations as `gql` tagged template literals.

| Operation | Type | What It Does |
|-----------|------|-------------|
| `START_SESSION` | Mutation | Creates a new session. Returns `{ sessionId, message }`. |
| `SEND_MESSAGE` | Mutation | Sends text to the AI. Returns `{ message, updates[{ field, value }], phase }`. |
| `UPDATE_FIELD` | Mutation | Manually updates one form field. Returns `{ firstName, lastName }`. |
| `GET_FORM_STATE` | Query | Fetches all 25 form fields for a session. |
| `ON_FORM_UPDATE` | Subscription | Listens for real-time field changes. Yields `{ field, value }`. |

---

### src/lib/apollo-provider.tsx

| Export | What It Does |
|--------|-------------|
| `ApolloWrapper({ children })` | Wraps children in `ApolloProvider` with the configured `client`. Used in `layout.tsx` to make GraphQL available to the entire app. |

---

### src/lib/schema.ts

Frontend form validation and type definitions.

| Export | What It Does |
|--------|-------------|
| `patientFormSchema` | A Yup validation schema defining all 25 form fields, their types, and defaults. Mirrors the backend's `PatientForm` model. |
| `PatientFormData` | TypeScript type inferred from the schema — provides type safety for all form operations. |
| `defaultValues` | All fields initialized to empty strings or `null` — used when creating the form. |

---

### src/lib/utils.ts

| Export | What It Does |
|--------|-------------|
| `cn(...inputs)` | Merges Tailwind CSS class names using `clsx` + `tailwind-merge`. Resolves conflicts (e.g. `"px-2 px-4"` becomes `"px-4"`). Used by every component. |

---

## How the Pieces Connect

### Voice Input Pipeline

```
User speaks → mic (getUserMedia)
  → MediaRecorder collects chunks
  → User clicks Send (or VAD triggers)
  → Chunks assembled into Blob
  → POST /transcribe (main.py)
  → Groq Whisper API
  → Transcribed text returned
```

### Conversation Pipeline

```
Transcribed text → sendMessage mutation (operations.ts)
  → Mutation.send_message (mutation.py)
  → process_user_message (conversation.py)
  → get_agent_response (llm.py)
  → Gemini/Groq API
  → JSON parsed: { response, extracted_fields, phase }
  → Form fields updated (form_state.py)
  → Updates published to subscribers (pub/sub)
  → Agent reply returned to frontend
```

### Real-Time Form Updates

```
form_state.publish_update() → asyncio.Queue
  → Subscription.on_form_update (subscription.py)
  → WebSocket push to frontend
  → useAgent's useSubscription callback
  → applyUpdate() → setValue() → form input updates on screen
```

### Text-to-Speech Pipeline

```
Agent reply returned → speak(response) in ConversationBar
  → SpeechSynthesisUtterance created (use-tts.ts)
  → Browser speaks the text
  → If user starts talking (detected by useVAD)
  → cancel() stops speech → startRecording() begins
```

### Manual Form Edit Sync

```
User types in form field → clicks away (blur)
  → Field.onBlur fires
  → onFieldEdit(name, value) called
  → updateField mutation (use-agent.ts)
  → Mutation.update_field (mutation.py)
  → form_state.update_form_fields()
  → Backend form stays in sync with frontend
```
