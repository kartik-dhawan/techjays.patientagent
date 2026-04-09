import json
import asyncio
import traceback
import httpx
from google import genai
from google.genai import types
from app.config import GEMINI_API_KEY, GROQ_API_KEY, LLM_PROVIDER
from app.core.prompts import SYSTEM_PROMPT

# ---------- Gemini (Google's AI) ----------

# Set up the Gemini client (only if we have an API key)
gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

# Models to try in order — if the first one is rate-limited, fall back to the lighter one
GEMINI_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite"]


async def _call_gemini(model: str, contents: list, system: str) -> str:
    """Makes a single API call to Google Gemini and returns the raw JSON text response.
    Asks for JSON output format so we can parse the AI's structured reply."""
    response = await gemini_client.aio.models.generate_content(
        model=model,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=system,
            response_mime_type="application/json",
        ),
    )
    return response.text


async def _try_gemini(contents: list, system: str) -> str | None:
    """Tries to get a response from Gemini. If one model is rate-limited (too many requests),
    it waits 3 seconds and retries, then tries the next model. Returns None if all fail."""
    for model in GEMINI_MODELS:
        for attempt in range(2):
            try:
                raw = await _call_gemini(model, contents, system)
                print(f"[LLM OK] gemini/{model}")
                return raw
            except Exception as e:
                err = str(e)
                if "429" in err or "RESOURCE_EXHAUSTED" in err:
                    if attempt == 0:
                        await asyncio.sleep(3)
                        continue
                    print(f"[LLM] gemini/{model} rate-limited, trying next...")
                    break
                else:
                    print(f"[LLM] gemini/{model} error: {err[:150]}")
                    break
    return None


# ---------- Groq (runs Llama AI, used as a backup) ----------

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama-3.3-70b-versatile"


async def _try_groq(messages: list[dict], system: str) -> str | None:
    """Tries to get a response from Groq's Llama model. This is used as a fallback
    when Gemini is unavailable. Sends the conversation as OpenAI-style chat messages."""
    if not GROQ_API_KEY:
        return None

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system},
            *messages,
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.7,
    }

    try:
        async with httpx.AsyncClient(timeout=30) as http:
            r = await http.post(
                GROQ_URL,
                json=payload,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
            )
            r.raise_for_status()
            data = r.json()
            raw = data["choices"][0]["message"]["content"]
            print(f"[LLM OK] groq/{GROQ_MODEL}")
            return raw
    except Exception as e:
        print(f"[LLM] groq error: {type(e).__name__}: {str(e)[:200]}")
        return None


# ---------- Main entry point ----------

async def get_agent_response(
    user_text: str,
    conversation_history: list[dict],
    form_state: dict,
    phase: str,
) -> dict:
    """The brain of the whole app. Takes the patient's latest message, the chat history,
    the current form state, and the conversation phase, then:
    1. Builds a prompt telling the AI what the patient has said so far and what's on the form
    2. Sends it to Gemini (or Groq as backup)
    3. Parses the AI's JSON response to get: a reply message, extracted form fields, and the next phase
    4. Returns a fallback message if everything fails"""

    # Inject the current form data and phase into the system prompt
    system = SYSTEM_PROMPT.format(
        form_state=json.dumps(form_state, indent=2),
        phase=phase,
    )

    # Build Gemini-format contents (Gemini needs "user"/"model" roles, and can't start with "model")
    gemini_contents = []
    for msg in conversation_history:
        role = "user" if msg["role"] == "user" else "model"
        if not gemini_contents and role == "model":
            continue
        gemini_contents.append(types.Content(role=role, parts=[types.Part(text=msg["content"])]))
    gemini_contents.append(types.Content(role="user", parts=[types.Part(text=user_text)]))

    # Build OpenAI-format messages for Groq (Groq uses "user"/"assistant" roles)
    groq_messages = []
    for msg in conversation_history:
        role = "user" if msg["role"] == "user" else "assistant"
        if not groq_messages and role == "assistant":
            continue
        groq_messages.append({"role": role, "content": msg["content"]})
    groq_messages.append({"role": "user", "content": user_text})

    raw = None

    # Try the configured provider, or auto-detect (gemini first, then groq)
    if LLM_PROVIDER == "gemini":
        raw = await _try_gemini(gemini_contents, system)
    elif LLM_PROVIDER == "groq":
        raw = await _try_groq(groq_messages, system)
    else:
        # auto: try gemini first, fall back to groq
        if GEMINI_API_KEY:
            raw = await _try_gemini(gemini_contents, system)
        if raw is None and GROQ_API_KEY:
            raw = await _try_groq(groq_messages, system)

    # Parse the AI's JSON response into a usable dict
    if raw:
        try:
            result = json.loads(raw)
            return {
                "response": result.get("response", "I'm sorry, could you repeat that?"),
                "extracted_fields": result.get("extracted_fields", {}),
                "phase": result.get("phase", phase),
            }
        except json.JSONDecodeError:
            print(f"[LLM] JSON parse failed: {raw[:300]}")

    # If everything failed, return a polite fallback
    print("[LLM] All providers failed.")
    return {
        "response": "I'm sorry, I didn't catch that. Could you please repeat?",
        "extracted_fields": {},
        "phase": phase,
    }
