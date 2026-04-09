from app.services import form_state as store
from app.services.llm import get_agent_response

# The first message the AI says when a patient starts a new session
GREETING = (
    "Hello! Welcome to our clinic. I'll be helping you with your registration today. "
    "Are you filling this form out for yourself, or on behalf of someone else?"
)


async def start_new_session() -> dict:
    """Creates a brand new registration session.
    Sets up an empty form, saves the welcome greeting as the first message,
    and returns the session ID + greeting to display in the chat."""
    session = store.create_session()
    store.add_message(session.session_id, "agent", GREETING)
    return {
        "session_id": session.session_id,
        "message": GREETING,
    }


async def process_user_message(session_id: str, text: str) -> dict:
    """The main conversation handler. When the patient says something, this function:
    1. Saves their message to the chat history
    2. Sends everything to the AI (conversation + current form data)
    3. The AI replies and extracts any info (like name, phone, etc.)
    4. Updates the form with the extracted info
    5. Pushes those updates to the frontend in real time
    6. Returns the AI's reply so it can be shown in the chat"""
    session = store.get_session(session_id)
    if not session:
        return {"message": "Session not found.", "updates": []}

    # Record user message
    store.add_message(session_id, "user", text)

    # Build conversation history for LLM (as plain dicts)
    history = [{"role": m.role, "content": m.content} for m in session.conversation]

    # Get LLM response
    llm_result = await get_agent_response(
        user_text=text,
        conversation_history=history[:-1],  # exclude current msg, sent separately
        form_state=session.form.model_dump(),
        phase=session.phase,
    )

    agent_text = llm_result["response"]
    extracted = llm_result["extracted_fields"]
    new_phase = llm_result["phase"]

    # Update form state and push each changed field to the frontend via WebSocket
    updates = []
    if extracted:
        store.update_form_fields(session_id, extracted)
        for field_name, value in extracted.items():
            await store.publish_update(session_id, field_name, str(value))
            updates.append({"field": field_name, "value": str(value)})

    # Move to the next conversation phase (e.g. from "personal_info" to "contact_info")
    store.set_phase(session_id, new_phase)

    # Record agent response
    store.add_message(session_id, "agent", agent_text)

    return {
        "message": agent_text,
        "updates": updates,
        "phase": new_phase,
    }
