import { gql } from "@apollo/client/core";

export const START_SESSION = gql`
  mutation StartSession {
    startSession {
      sessionId
      message
    }
  }
`;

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

export const UPDATE_FIELD = gql`
  mutation UpdateField($sessionId: String!, $field: String!, $value: String!) {
    updateField(sessionId: $sessionId, field: $field, value: $value) {
      firstName
      lastName
    }
  }
`;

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

export const ON_FORM_UPDATE = gql`
  subscription OnFormUpdate($sessionId: String!) {
    onFormUpdate(sessionId: $sessionId) {
      field
      value
    }
  }
`;
