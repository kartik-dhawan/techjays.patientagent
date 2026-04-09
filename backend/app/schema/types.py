import strawberry
from typing import Optional

# These are GraphQL type definitions — they tell the frontend what shape the data will be in.
# Think of them as blueprints for the data that flows between backend and frontend.


@strawberry.type
class PatientFormType:
    """The complete patient form as seen by GraphQL. Every field the registration form can hold."""
    first_name: str
    last_name: str
    date_of_birth: str
    gender: str
    phone: str
    email: str
    street_address: str
    city: str
    state: str
    zip_code: str
    has_insurance: Optional[bool]
    insurance_provider: str
    policy_number: str
    group_number: str
    reason_for_visit: str
    allergies: str
    current_medications: str
    pre_existing_conditions: str
    emergency_contact_name: str
    emergency_contact_relationship: str
    emergency_contact_phone: str
    is_proxy: Optional[bool]
    proxy_first_name: str
    proxy_last_name: str
    proxy_relationship: str
    proxy_phone: str


@strawberry.type
class FormUpdateType:
    """A single field change — e.g. field="first_name", value="John".
    Sent to the frontend whenever the AI extracts info from the conversation."""
    field: str
    value: str


@strawberry.type
class SessionResponse:
    """What the frontend gets back when a new session starts — a unique ID and a welcome message."""
    session_id: str
    message: str


@strawberry.type
class AgentResponse:
    """What the frontend gets back after sending a message — the AI's reply, any form updates, and the current phase."""
    message: str
    updates: list[FormUpdateType]
    phase: str


@strawberry.type
class ConversationMessageType:
    """A single chat message with who said it (role) and what they said (content)."""
    role: str
    content: str
