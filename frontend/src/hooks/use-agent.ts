"use client";

import { useState, useCallback, useRef } from "react";
import { useMutation, useSubscription } from "@apollo/client/react";
import { START_SESSION, SEND_MESSAGE, UPDATE_FIELD, ON_FORM_UPDATE } from "@/lib/graphql/operations";
import { UseFormSetValue } from "react-hook-form";
import { PatientFormData } from "@/lib/schema";

// Maps backend field names to frontend form field names.
// Both happen to be the same here, but this mapping layer allows them to diverge if needed.
const FIELD_MAP: Record<string, keyof PatientFormData> = {
  first_name: "first_name",
  last_name: "last_name",
  date_of_birth: "date_of_birth",
  gender: "gender",
  phone: "phone",
  email: "email",
  street_address: "street_address",
  city: "city",
  state: "state",
  zip_code: "zip_code",
  has_insurance: "has_insurance",
  insurance_provider: "insurance_provider",
  policy_number: "policy_number",
  group_number: "group_number",
  reason_for_visit: "reason_for_visit",
  allergies: "allergies",
  current_medications: "current_medications",
  pre_existing_conditions: "pre_existing_conditions",
  emergency_contact_name: "emergency_contact_name",
  emergency_contact_relationship: "emergency_contact_relationship",
  emergency_contact_phone: "emergency_contact_phone",
  is_proxy: "is_proxy",
  proxy_first_name: "proxy_first_name",
  proxy_last_name: "proxy_last_name",
  proxy_relationship: "proxy_relationship",
  proxy_phone: "proxy_phone",
};

interface Message {
  role: "user" | "agent";
  content: string;
}

// Takes a form field update from the backend and applies it to the frontend form.
// Converts "true"/"false" strings to actual booleans for checkbox fields.
function applyUpdate(
  update: { field: string; value: string },
  setValue: UseFormSetValue<PatientFormData>
) {
  const formField = FIELD_MAP[update.field];
  if (!formField) return;
  const val =
    update.value === "true"
      ? true
      : update.value === "false"
        ? false
        : update.value;
  setValue(formField, val as never, { shouldValidate: true });
}

// The main hook that connects the frontend to the backend agent.
// Manages the session lifecycle, sends/receives messages, and auto-fills form fields
// when the AI extracts data from the conversation. Also subscribes to real-time updates via WebSocket.
export function useAgent(setValue: UseFormSetValue<PatientFormData>) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [phase, setPhase] = useState("greeting");

  const [startSessionMutation] = useMutation(START_SESSION);
  const [sendMessageMutation] = useMutation(SEND_MESSAGE);
  const [updateFieldMutation] = useMutation(UPDATE_FIELD);

  // Listen for real-time form updates via WebSocket — when the AI extracts a field,
  // this instantly updates the form on screen without waiting for the full response
  useSubscription(ON_FORM_UPDATE, {
    variables: { sessionId: sessionId || "" },
    skip: !sessionId,
    onData: (options) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = options as any;
      const update = result?.data?.data?.onFormUpdate;
      if (update) applyUpdate(update, setValue);
    },
  });

  // Creates a new session on the backend. If silent=true, doesn't show the greeting in chat
  // (used when the user picks from the poll, so we skip the generic greeting).
  const startSession = useCallback(async (silent = false) => {
    const result = await startSessionMutation();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = result.data as any;
    if (data?.startSession) {
      sessionIdRef.current = data.startSession.sessionId;
      setSessionId(data.startSession.sessionId);
      if (!silent) {
        setMessages([{ role: "agent", content: data.startSession.message }]);
      }
      return data.startSession.message as string;
    }
    return null;
  }, [startSessionMutation]);

  // Sends the patient's message to the AI agent. Adds the user's message to the chat,
  // waits for the AI's response, updates the conversation phase, and applies any form field updates.
  const sendMessage = useCallback(
    async (text: string) => {
      const sid = sessionIdRef.current || sessionId;
      if (!sid || isProcessing) return null;

      setIsProcessing(true);
      setMessages((prev) => [...prev, { role: "user", content: text }]);

      try {
        const result = await sendMessageMutation({
          variables: { sessionId: sid, text },
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = result.data as any;

        if (data?.sendMessage) {
          const agentMsg: string = data.sendMessage.message;
          setPhase(data.sendMessage.phase);
          setMessages((prev) => [...prev, { role: "agent", content: agentMsg }]);

          // Also apply updates from mutation response (backup for subscription)
          for (const update of data.sendMessage.updates) {
            applyUpdate(update, setValue);
          }

          return agentMsg;
        }
      } finally {
        setIsProcessing(false);
      }
      return null;
    },
    [sessionId, isProcessing, sendMessageMutation, setValue]
  );

  // Sends a manual field edit to the backend (when the patient types directly into a form field)
  const updateField = useCallback(
    async (field: string, value: string) => {
      if (!sessionId) return;
      await updateFieldMutation({
        variables: { sessionId, field, value },
      });
    },
    [sessionId, updateFieldMutation]
  );

  return {
    sessionId,
    messages,
    isProcessing,
    phase,
    startSession,
    sendMessage,
    updateField,
  };
}
