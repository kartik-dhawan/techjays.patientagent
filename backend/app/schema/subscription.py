import asyncio
from typing import AsyncGenerator
import strawberry
from app.services import form_state as store
from app.schema.types import FormUpdateType


@strawberry.type
class Subscription:
    """GraphQL subscriptions — these are live connections that push updates to the frontend in real time."""

    @strawberry.subscription
    async def on_form_update(self, session_id: str) -> AsyncGenerator[FormUpdateType, None]:
        """Opens a live WebSocket connection. Whenever the AI extracts a new form field value
        from the conversation, this pushes it to the frontend instantly so the form updates
        in real time as the patient talks."""
        queue = store.subscribe(session_id)
        try:
            while True:
                update = await queue.get()
                yield FormUpdateType(
                    field=update["field"],
                    value=update["value"],
                )
        except asyncio.CancelledError:
            store.unsubscribe(session_id, queue)
