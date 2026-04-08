import strawberry
from typing import Optional


@strawberry.type
class PatientFormType:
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
    field: str
    value: str


@strawberry.type
class SessionResponse:
    session_id: str
    message: str


@strawberry.type
class AgentResponse:
    message: str
    updates: list[FormUpdateType]
    phase: str


@strawberry.type
class ConversationMessageType:
    role: str
    content: str
