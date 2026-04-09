import asyncio
import uuid
from app.models.patient import PatientForm, ConversationMessage, SessionData


# In-memory storage — all sessions live here while the server is running.
# If the server restarts, all sessions are lost (no database).
_sessions: dict[str, SessionData] = {}

# Tracks which frontends are listening for real-time form updates (via WebSocket)
_subscribers: dict[str, list[asyncio.Queue]] = {}


def create_session() -> SessionData:
    """Creates a new patient session with a unique 8-character ID.
    Sets up an empty form and an empty subscriber list for real-time updates."""
    session_id = str(uuid.uuid4())[:8]
    session = SessionData(session_id=session_id)
    _sessions[session_id] = session
    _subscribers[session_id] = []
    return session


def get_session(session_id: str) -> SessionData | None:
    """Looks up a session by its ID. Returns None if the session doesn't exist."""
    return _sessions.get(session_id)


def update_form_fields(session_id: str, fields: dict) -> PatientForm | None:
    """Updates one or more fields on the patient's form.
    For example: {"first_name": "John", "last_name": "Smith"} would fill in those two fields."""
    session = _sessions.get(session_id)
    if not session:
        return None

    for key, value in fields.items():
        if hasattr(session.form, key):
            setattr(session.form, key, value)

    return session.form


def add_message(session_id: str, role: str, content: str):
    """Adds a chat message to the session's conversation history.
    role is "user" (patient) or "agent" (AI assistant)."""
    session = _sessions.get(session_id)
    if session:
        session.conversation.append(ConversationMessage(role=role, content=content))


def set_phase(session_id: str, phase: str):
    """Updates which step of the registration the patient is on.
    Phases go: greeting -> personal_info -> contact_info -> address -> insurance -> medical -> emergency_contact -> summary."""
    session = _sessions.get(session_id)
    if session:
        session.phase = phase


# --- Pub/Sub for real-time form updates ---
# This is like a mini notification system. The frontend "subscribes" to a session,
# and whenever a form field changes, the update gets "published" to all listeners.

def subscribe(session_id: str) -> asyncio.Queue:
    """Registers a frontend to receive live form updates for this session.
    Returns a queue that will receive updates as they happen."""
    queue = asyncio.Queue()
    _subscribers.setdefault(session_id, []).append(queue)
    return queue


def unsubscribe(session_id: str, queue: asyncio.Queue):
    """Removes a frontend from receiving live updates (e.g. when they disconnect)."""
    if session_id in _subscribers:
        try:
            _subscribers[session_id].remove(queue)
        except ValueError:
            pass


async def publish_update(session_id: str, field_name: str, value: str):
    """Sends a form field update to all connected frontends watching this session.
    This is what makes the form fill in automatically as the patient talks."""
    for queue in _subscribers.get(session_id, []):
        await queue.put({"field": field_name, "value": value})
