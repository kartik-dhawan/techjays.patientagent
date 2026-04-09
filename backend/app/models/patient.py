from pydantic import BaseModel
from typing import Optional


class PatientForm(BaseModel):
    """Holds all the patient registration fields. Starts empty and gets filled in
    as the patient talks to the AI assistant. Each field maps to a form input on the frontend."""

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

    # Proxy / Dependent — used when someone else (like a parent) fills the form on behalf of the patient
    is_proxy: Optional[bool] = None
    proxy_first_name: str = ""
    proxy_last_name: str = ""
    proxy_relationship: str = ""
    proxy_phone: str = ""


class ConversationMessage(BaseModel):
    """A single message in the chat. role is either "user" (the patient) or "agent" (the AI)."""
    role: str  # "user" or "agent"
    content: str


class SessionData(BaseModel):
    """Everything about one patient's registration session — their form data, chat history,
    and which step of the registration they're currently on (the 'phase')."""
    session_id: str
    form: PatientForm = PatientForm()
    conversation: list[ConversationMessage] = []
    phase: str = "greeting"
