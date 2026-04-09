import strawberry
from app.services import form_state as store
from app.schema.types import PatientFormType, ConversationMessageType


@strawberry.type
class Query:
    """GraphQL queries — these are read-only requests to fetch data without changing anything."""

    @strawberry.field
    def form_state(self, session_id: str) -> PatientFormType | None:
        """Returns all the current form field values for a given session.
        The frontend uses this to display what's been filled in so far."""
        session = store.get_session(session_id)
        if not session:
            return None
        data = session.form.model_dump()
        return PatientFormType(**data)

    @strawberry.field
    def conversation(self, session_id: str) -> list[ConversationMessageType]:
        """Returns the full chat history (all user + agent messages) for a session.
        Used to show the conversation thread in the chat panel."""
        session = store.get_session(session_id)
        if not session:
            return []
        return [
            ConversationMessageType(role=m.role, content=m.content)
            for m in session.conversation
        ]
