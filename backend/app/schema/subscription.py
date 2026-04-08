import asyncio
from typing import AsyncGenerator
import strawberry
from app.services import form_state as store
from app.schema.types import FormUpdateType


@strawberry.type
class Subscription:
    @strawberry.subscription
    async def on_form_update(self, session_id: str) -> AsyncGenerator[FormUpdateType, None]:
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
