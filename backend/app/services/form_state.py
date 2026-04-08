import asyncio
import uuid
from app.models.patient import PatientForm, ConversationMessage, SessionData


# In-memory session store
_sessions: dict[str, SessionData] = {}
_subscribers: dict[str, list[asyncio.Queue]] = {}


def create_session() -> SessionData:
    session_id = str(uuid.uuid4())[:8]
    session = SessionData(session_id=session_id)
    _sessions[session_id] = session
    _subscribers[session_id] = []
    return session


def get_session(session_id: str) -> SessionData | None:
    return _sessions.get(session_id)


def update_form_fields(session_id: str, fields: dict) -> PatientForm | None:
    session = _sessions.get(session_id)
    if not session:
        return None

    for key, value in fields.items():
        if hasattr(session.form, key):
            setattr(session.form, key, value)

    return session.form


def add_message(session_id: str, role: str, content: str):
    session = _sessions.get(session_id)
    if session:
        session.conversation.append(ConversationMessage(role=role, content=content))


def set_phase(session_id: str, phase: str):
    session = _sessions.get(session_id)
    if session:
        session.phase = phase


# --- Pub/Sub for real-time form updates ---

def subscribe(session_id: str) -> asyncio.Queue:
    queue = asyncio.Queue()
    _subscribers.setdefault(session_id, []).append(queue)
    return queue


def unsubscribe(session_id: str, queue: asyncio.Queue):
    if session_id in _subscribers:
        try:
            _subscribers[session_id].remove(queue)
        except ValueError:
            pass


async def publish_update(session_id: str, field_name: str, value: str):
    for queue in _subscribers.get(session_id, []):
        await queue.put({"field": field_name, "value": value})
