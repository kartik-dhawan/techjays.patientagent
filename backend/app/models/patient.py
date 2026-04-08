from pydantic import BaseModel
from typing import Optional


class PatientForm(BaseModel):
    # Personal
    first_name: str = ""
    last_name: str = ""
    date_of_birth: str = ""
    gender: str = ""
    phone: str = ""
    email: str = ""

    # Address
    street_address: str = ""
    city: str = ""
    state: str = ""
    zip_code: str = ""

    # Insurance
    has_insurance: Optional[bool] = None
    insurance_provider: str = ""
    policy_number: str = ""
    group_number: str = ""

    # Medical
    reason_for_visit: str = ""
    allergies: str = ""
    current_medications: str = ""
    pre_existing_conditions: str = ""

    # Emergency Contact
    emergency_contact_name: str = ""
    emergency_contact_relationship: str = ""
    emergency_contact_phone: str = ""

    # Proxy / Dependent
    is_proxy: Optional[bool] = None
    proxy_first_name: str = ""
    proxy_last_name: str = ""
    proxy_relationship: str = ""
    proxy_phone: str = ""


class ConversationMessage(BaseModel):
    role: str  # "user" or "agent"
    content: str


class SessionData(BaseModel):
    session_id: str
    form: PatientForm = PatientForm()
    conversation: list[ConversationMessage] = []
    phase: str = "greeting"
