import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto")  # "gemini", "groq", or "auto"
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
