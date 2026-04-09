import strawberry
from app.services.conversation import start_new_session, process_user_message
from app.services import form_state as store
from app.schema.types import SessionResponse, AgentResponse, FormUpdateType, PatientFormType


@strawberry.type
class Mutation:
    """GraphQL mutations — these are actions that change data (like creating a session or sending a message)."""

    @strawberry.mutation
    async def start_session(self) -> SessionResponse:
        """Creates a brand new registration session and returns a welcome greeting.
        Called when the patient first opens the app or clicks the mic button."""
        result = await start_new_session()
        return SessionResponse(
            session_id=result["session_id"],
            message=result["message"],
        )

    @strawberry.mutation
    async def send_message(self, session_id: str, text: str) -> AgentResponse:
        """Takes what the patient said (as text), sends it to the AI, and returns:
        - The AI's reply message
        - Any form fields that were extracted from the patient's words
        - The current conversation phase (e.g. "personal_info", "insurance")"""
        result = await process_user_message(session_id, text)
        updates = [
            FormUpdateType(field=u["field"], value=u["value"])
            for u in result["updates"]
        ]
        return AgentResponse(
            message=result["message"],
            updates=updates,
            phase=result["phase"],
        )

    @strawberry.mutation
    async def update_field(
        self, session_id: str, field: str, value: str
    ) -> PatientFormType | None:
        """Lets the patient manually edit a form field from the UI (e.g. fix a typo).
        Updates the backend's stored form data to stay in sync."""
        form = store.update_form_fields(session_id, {field: value})
        if not form:
            return None
        return PatientFormType(**form.model_dump())
