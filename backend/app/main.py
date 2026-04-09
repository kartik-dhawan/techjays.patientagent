from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from strawberry.fastapi import GraphQLRouter
from strawberry.subscriptions import GRAPHQL_TRANSPORT_WS_PROTOCOL, GRAPHQL_WS_PROTOCOL
import httpx

from app.config import FRONTEND_URL, GROQ_API_KEY
from app.schema import schema

# Create the main backend app
app = FastAPI(title="Patient Onboarding Agent")

# Allow the frontend to talk to the backend (different ports = different origins)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Set up GraphQL endpoint with WebSocket support for real-time updates
graphql_router = GraphQLRouter(
    schema,
    subscription_protocols=[GRAPHQL_TRANSPORT_WS_PROTOCOL, GRAPHQL_WS_PROTOCOL],
)

# Mount GraphQL at /graphql so the frontend can send queries/mutations there
app.include_router(graphql_router, prefix="/graphql")


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    """Takes an audio file from the user's microphone, sends it to Groq's Whisper AI,
    and returns the spoken words as text. This is how voice input gets converted to text."""
    audio_bytes = await file.read()

    async with httpx.AsyncClient(timeout=30) as http:
        r = await http.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
            files={"file": (file.filename or "audio.webm", audio_bytes, file.content_type or "audio/webm")},
            data={"model": "whisper-large-v3-turbo", "language": "en"},
        )
        r.raise_for_status()
        result = r.json()

    return {"text": result.get("text", "")}


@app.get("/health")
def health():
    """Simple check to see if the backend server is running. Returns "ok" if everything is fine."""
    return {"status": "ok"}
