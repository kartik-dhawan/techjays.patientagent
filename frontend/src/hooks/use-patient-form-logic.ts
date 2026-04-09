"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { patientFormSchema, defaultValues, PatientFormData } from "@/lib/schema";
import { useAgent } from "@/hooks/use-agent";
import { useTTS } from "@/hooks/use-tts";

// All form-related logic in one hook — wires up react-hook-form, the backend agent,
// and text-to-speech. The page just calls this hook and passes the returned values
// to the pure UI components (PatientForm, ConversationPanel, ConversationBar).
export function usePatientFormLogic() {
  // Set up the form with validation — all fields start empty
  const { register, watch, setValue, getValues } = useForm<PatientFormData>({
    resolver: yupResolver(patientFormSchema),
    defaultValues,
  });

  // Connect to the backend agent — handles sessions, messages, and form updates
  const { sessionId, messages, isProcessing, phase, startSession, sendMessage, updateField } =
    useAgent(setValue);

  // Text-to-speech — makes the AI's replies audible
  const { isSpeaking, speak, cancel: cancelSpeech } = useTTS();

  // Handles when user clicks "Myself" or "Someone else" in the poll.
  // Starts a session quietly (no greeting shown) and sends their choice as the first message.
  const handleQuickReply = useCallback(
    async (text: string) => {
      await startSession(true);
      const response = await sendMessage(text);
      if (response) speak(response);
    },
    [startSession, sendMessage, speak]
  );

  return {
    // Form methods — passed to PatientForm UI
    form: { register, watch, getValues },

    // Agent state — used by page layout and chat components
    agent: { sessionId, messages, isProcessing, phase, startSession, sendMessage, updateField },

    // TTS controls — used by conversation bar
    tts: { isSpeaking, speak, cancelSpeech },

    // Quick reply handler — used by conversation panel poll buttons
    handleQuickReply,
  };
}
