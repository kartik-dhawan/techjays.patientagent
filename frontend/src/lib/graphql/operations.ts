import { gql } from "@apollo/client/core";

// All the GraphQL operations (queries, mutations, subscriptions) used to talk to the backend.

// Creates a new patient registration session — returns a session ID and welcome greeting
export const START_SESSION = gql`
  mutation StartSession {
    startSession {
      sessionId
      message
    }
  }
`;

// Sends the patient's message to the AI agent and gets back:
// - The AI's reply (message)
// - Any form fields the AI extracted (updates)
// - The current conversation step (phase)
export const SEND_MESSAGE = gql`
  mutation SendMessage($sessionId: String!, $text: String!) {
    sendMessage(sessionId: $sessionId, text: $text) {
      message
      updates {
        field
        value
      }
      phase
    }
  }
`;

// Manually updates a single form field (used when the patient types directly into the form)
export const UPDATE_FIELD = gql`
  mutation UpdateField($sessionId: String!, $field: String!, $value: String!) {
    updateField(sessionId: $sessionId, field: $field, value: $value) {
      firstName
      lastName
    }
  }
`;

// Fetches the complete current form state — all fields and their values
export const GET_FORM_STATE = gql`
  query GetFormState($sessionId: String!) {
    formState(sessionId: $sessionId) {
      firstName
      lastName
      dateOfBirth
      gender
      phone
      email
      streetAddress
      city
      state
      zipCode
      hasInsurance
      insuranceProvider
      policyNumber
      groupNumber
      reasonForVisit
      allergies
      currentMedications
      preExistingConditions
      emergencyContactName
      emergencyContactRelationship
      emergencyContactPhone
      isProxy
      proxyFirstName
      proxyLastName
      proxyRelationship
      proxyPhone
    }
  }
`;

// Real-time subscription — listens for form field changes pushed from the backend via WebSocket
export const ON_FORM_UPDATE = gql`
  subscription OnFormUpdate($sessionId: String!) {
    onFormUpdate(sessionId: $sessionId) {
      field
      value
    }
  }
`;
