"""
End-to-end test script for the Patient Onboarding Agent.
Simulates a full patient conversation via GraphQL mutations.

Usage:
  1. Start the backend:  uvicorn app.main:app --port 8000
  2. Run this script:    python test_flow.py
"""

import httpx
import json
import time
import sys

API = "http://localhost:8000/graphql"

# Color helpers for terminal output
GREEN = "\033[92m"
BLUE = "\033[94m"
YELLOW = "\033[93m"
CYAN = "\033[96m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"


def gql(query: str, variables: dict = None) -> dict:
    """Sends a GraphQL query to the backend and returns the response data.
    If there's an error, prints it in red and stops the script."""
    payload = {"query": query}
    if variables:
        payload["variables"] = variables
    r = httpx.post(API, json=payload, timeout=30)
    r.raise_for_status()
    data = r.json()
    if "errors" in data:
        print(f"{RED}GraphQL Error: {data['errors']}{RESET}")
        sys.exit(1)
    return data["data"]


def print_agent(msg: str):
    """Prints an agent message in blue with a bold "Agent:" label."""
    print(f"\n  {BLUE}{BOLD}Agent:{RESET} {BLUE}{msg}{RESET}")


def print_user(msg: str):
    """Prints a user message in green with a bold "You:" label."""
    print(f"\n  {GREEN}{BOLD}You:{RESET} {GREEN}{msg}{RESET}")


def print_updates(updates: list):
    """Prints the form fields that were extracted from the conversation (shown in yellow)."""
    if updates:
        for u in updates:
            print(f"    {YELLOW}  -> {u['field']}: {u['value']}{RESET}")


def print_form(session_id: str):
    """Fetches and displays the current form state from the backend.
    Only shows fields that have been filled in, skipping empty ones."""
    data = gql("""
        query GetForm($sid: String!) {
            formState(sessionId: $sid) {
                firstName lastName dateOfBirth gender phone email
                streetAddress city state zipCode
                hasInsurance insuranceProvider policyNumber groupNumber
                reasonForVisit allergies currentMedications preExistingConditions
                emergencyContactName emergencyContactRelationship emergencyContactPhone
                isProxy proxyFirstName proxyLastName proxyRelationship proxyPhone
            }
        }
    """, {"sid": session_id})

    form = data["formState"]
    filled = {k: v for k, v in form.items() if v and v != "None"}

    print(f"\n  {CYAN}{BOLD}--- Current Form State ---{RESET}")
    if not filled:
        print(f"  {CYAN}(empty){RESET}")
    for k, v in filled.items():
        print(f"  {CYAN}{k}: {v}{RESET}")
    print(f"  {CYAN}-------------------------{RESET}")


def send(session_id: str, text: str, pause: float = 1.0):
    """Simulates a patient saying something — prints the message, waits a bit (to feel natural),
    then sends it to the backend and prints the AI's response + any form field updates."""
    print_user(text)
    time.sleep(pause)  # simulate natural pacing

    data = gql("""
        mutation Send($sid: String!, $text: String!) {
            sendMessage(sessionId: $sid, text: $text) {
                message
                updates { field value }
                phase
            }
        }
    """, {"sid": session_id, "text": text})

    result = data["sendMessage"]
    print_agent(result["message"])
    print_updates(result["updates"])
    return result


# ---------- CONVERSATION SCENARIOS ----------

SCENARIO_SELF = [
    "I'm filling this out for myself.",
    "My name is John Smith.",
    "I was born on March 15, 1985. I'm male.",
    "My phone number is 555-123-4567 and my email is john.smith@email.com",
    "I live at 123 Oak Street, Austin, Texas, 78701",
    "Wait, actually my zip code is 78702",               # <-- dynamic correction
    "Yes, I have insurance. It's Blue Cross Blue Shield, policy number BC123456, group number GRP789",
    "I'm here because I've been having recurring headaches for the past two weeks.",
    "I'm allergic to penicillin. I take lisinopril daily. I have high blood pressure.",
    "My emergency contact is my wife, Sarah Smith. Her number is 555-987-6543.",
]

SCENARIO_PROXY = [
    "I'm filling this out for my daughter.",
    "My name is Maria Garcia and my phone is 555-222-3333. I'm her mother.",
    "My daughter's name is Sofia Garcia.",
    "She was born on June 20, 2018. She's female.",
    "Her phone... well, she doesn't have one. Use mine: 555-222-3333. Email is maria.garcia@email.com",
    "We live at 456 Elm Drive, Dallas, Texas, 75201",
    "She's covered under my insurance — Aetna, policy AET567890, group GRP456",
    "She has a persistent cough and a mild fever.",
    "No known allergies. No medications. No pre-existing conditions.",
    "Emergency contact is my husband, Carlos Garcia, 555-222-4444.",
]


def run_scenario(name: str, messages: list):
    """Runs a complete test conversation from start to finish.
    Creates a new session, sends each message in order, and shows the final form."""
    print(f"\n{'='*60}")
    print(f"{BOLD}  SCENARIO: {name}{RESET}")
    print(f"{'='*60}")

    # Start session
    data = gql("""
        mutation { startSession { sessionId message } }
    """)
    session_id = data["startSession"]["sessionId"]
    greeting = data["startSession"]["message"]

    print(f"\n  {YELLOW}Session: {session_id}{RESET}")
    print_agent(greeting)

    # Run conversation
    for msg in messages:
        result = send(session_id, msg, pause=0.5)

    # Show final form
    print_form(session_id)
    print(f"\n  {BOLD}Scenario complete!{RESET}\n")
    return session_id


def main():
    """The main test runner. Checks if the backend is alive, lets you pick a scenario
    (self-registration, proxy registration, or both), and runs it."""
    print(f"\n{BOLD}Patient Onboarding Agent — E2E Test{RESET}")
    print(f"Targeting: {API}\n")

    # Quick health check
    try:
        r = httpx.get("http://localhost:8000/health", timeout=5)
        r.raise_for_status()
        print(f"{GREEN}Backend is running.{RESET}")
    except Exception:
        print(f"{RED}Backend not reachable at localhost:8000. Start it first:{RESET}")
        print(f"  cd backend && source venv/bin/activate && uvicorn app.main:app --port 8000")
        sys.exit(1)

    # Pick scenario
    print(f"\nWhich scenario to run?")
    print(f"  1. Self-registration (with mid-conversation correction)")
    print(f"  2. Proxy/dependent registration (parent for child)")
    print(f"  3. Both")

    choice = input(f"\nEnter 1, 2, or 3 [default: 3]: ").strip() or "3"

    if choice in ("1", "3"):
        run_scenario("Self-Registration", SCENARIO_SELF)
    if choice in ("2", "3"):
        run_scenario("Proxy Registration (Parent for Child)", SCENARIO_PROXY)

    print(f"\n{GREEN}{BOLD}All done! The GraphQL Playground is at http://localhost:8000/graphql{RESET}\n")


if __name__ == "__main__":
    main()
