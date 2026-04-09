# Patient Onboarding Agent - Setup Guide

A voice-first AI registration assistant that helps patients fill out their hospital registration form through natural conversation.

## Prerequisites

- Python 3.10+
- Node.js 18+
- npm
- A [Gemini API key](https://aistudio.google.com/apikey) and/or a [Groq API key](https://console.groq.com/keys)

---

## Backend (FastAPI + GraphQL)

### 1. Go to the backend folder

```bash
cd backend
```

### 2. Create a virtual environment

```bash
python3 -m venv venv
```

### 3. Activate the virtual environment

```bash
# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Set up environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your API keys:

```
GEMINI_API_KEY=your_gemini_api_key_here
GROQ_API_KEY=your_groq_api_key_here
```

- **Gemini** is the primary AI provider (for the conversation agent).
- **Groq** is used for speech-to-text (Whisper) and as a fallback AI provider.
- You need at least one of the two. Both is recommended.

### 6. Start the backend server

```bash
uvicorn app.main:app --reload --port 8000
```

The backend will be running at:
- API: http://localhost:8000
- GraphQL Playground: http://localhost:8000/graphql
- Health check: http://localhost:8000/health

---

## Frontend (Next.js + React)

### 1. Go to the frontend folder

```bash
cd frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the dev server

```bash
npm run dev
```

The frontend will be running at http://localhost:3000.

---

## Quick Start (both at once)

If you've already done the setup above at least once, you can start both services together:

```bash
chmod +x start.sh
./start.sh
```

This runs the backend on port 8000 and the frontend on port 3000. Press `Ctrl+C` to stop both.

---

## Testing

There's a test script that simulates a full patient conversation against the backend:

```bash
cd backend
source venv/bin/activate
python test_flow.py
```

Make sure the backend is running first (`uvicorn app.main:app --port 8000`).

---

## How It Works

1. Patient opens the app and clicks the mic button or picks "Myself" / "Someone else"
2. They speak into the mic — audio is sent to Groq Whisper for transcription
3. The transcribed text is sent to the AI agent (Gemini or Groq Llama)
4. The AI replies conversationally and extracts form fields (name, phone, etc.)
5. Extracted fields auto-fill the form in real time via GraphQL subscriptions
6. The AI's reply is spoken back using the browser's text-to-speech
7. The patient can also manually edit any form field directly

---

## Project Structure

```
.
├── backend/                  # FastAPI + Strawberry GraphQL
│   ├── app/
│   │   ├── main.py           # App entry point, /transcribe & /health endpoints
│   │   ├── config.py         # Environment variables
│   │   ├── core/
│   │   │   └── prompts.py    # AI system prompt
│   │   ├── models/
│   │   │   └── patient.py    # Data models (PatientForm, SessionData)
│   │   ├── schema/           # GraphQL schema (queries, mutations, subscriptions)
│   │   └── services/
│   │       ├── conversation.py  # Conversation flow logic
│   │       ├── form_state.py    # In-memory session + pub/sub
│   │       └── llm.py           # AI provider calls (Gemini + Groq)
│   └── test_flow.py          # E2E test script
│
├── frontend/                 # Next.js 16 + React 19
│   └── src/
│       ├── app/
│       │   └── page.tsx      # Main page layout
│       ├── components/
│       │   ├── form/
│       │   │   └── patient-form.tsx     # Registration form UI
│       │   ├── ui/                      # Reusable UI components
│       │   │   ├── conversation-bar.tsx # Voice input bar
│       │   │   └── live-waveform.tsx    # Audio visualization
│       │   └── voice/
│       │       └── conversation-panel.tsx # Chat display
│       ├── hooks/
│       │   ├── use-patient-form-logic.ts # Form + agent + TTS logic
│       │   ├── use-agent.ts              # Backend communication
│       │   ├── use-speech.ts             # Mic recording + transcription
│       │   ├── use-tts.ts                # Text-to-speech
│       │   └── use-vad.ts                # Voice activity detection
│       └── lib/
│           ├── graphql/                  # Apollo client + operations
│           └── schema.ts                 # Form validation schema
│
└── start.sh                  # Starts both services
```
