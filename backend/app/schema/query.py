import strawberry
from app.services import form_state as store
from app.schema.types import PatientFormType, ConversationMessageType


@strawberry.type
class Query:
    @strawberry.field
    def form_state(self, session_id: str) -> PatientFormType | None:
        session = store.get_session(session_id)
        if not session:
            return None
        data = session.form.model_dump()
        return PatientFormType(**data)

    @strawberry.field
    def conversation(self, session_id: str) -> list[ConversationMessageType]:
        session = store.get_session(session_id)
        if not session:
            return []
        return [
            ConversationMessageType(role=m.role, content=m.content)
            for m in session.conversation
        ]
