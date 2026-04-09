import os
from dotenv import load_dotenv

# Load environment variables from .env file so we can use API keys and settings
load_dotenv()

# API key for Google Gemini (the AI that powers the conversation)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# API key for Groq (used for speech-to-text and as a backup AI provider)
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

# Which AI to use: "gemini", "groq", or "auto" (try gemini first, fall back to groq)
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto")

# The URL where the frontend app is running (needed for allowing cross-origin requests)
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
