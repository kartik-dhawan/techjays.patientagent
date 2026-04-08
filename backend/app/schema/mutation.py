import strawberry
from app.services.conversation import start_new_session, process_user_message
from app.services import form_state as store
from app.schema.types import SessionResponse, AgentResponse, FormUpdateType, PatientFormType


@strawberry.type
class Mutation:
    @strawberry.mutation
    async def start_session(self) -> SessionResponse:
        result = await start_new_session()
        return SessionResponse(
            session_id=result["session_id"],
            message=result["message"],
        )

    @strawberry.mutation
    async def send_message(self, session_id: str, text: str) -> AgentResponse:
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
        """Manual field correction from the UI."""
        form = store.update_form_fields(session_id, {field: value})
        if not form:
            return None
        return PatientFormType(**form.model_dump())
