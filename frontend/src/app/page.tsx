"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { patientFormSchema, defaultValues, PatientFormData } from "@/lib/schema";
import { useAgent } from "@/hooks/use-agent";
import { useTTS } from "@/hooks/use-tts";
import { PatientForm } from "@/components/form/patient-form";
import { ConversationBar } from "@/components/ui/conversation-bar";
import { ConversationPanel } from "@/components/voice/conversation-panel";

export default function Home() {
  const { register, watch, setValue, getValues } = useForm<PatientFormData>({
    resolver: yupResolver(patientFormSchema),
    defaultValues,
  });

  const { sessionId, messages, isProcessing, phase, startSession, sendMessage, updateField } =
    useAgent(setValue);

  const { isSpeaking, speak, cancel: cancelSpeech } = useTTS();

  // Quick reply from poll — starts session silently, sends the choice as first message
  const handleQuickReply = useCallback(async (text: string) => {
    await startSession(true); // silent — don't show backend greeting
    const response = await sendMessage(text);
    if (response) speak(response);
  }, [startSession, sendMessage, speak]);

  return (
    <div className="flex flex-col h-screen bg-black">
      {/* Header */}
      <header className="px-10 py-5 flex items-end justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Patient Onboarding
          </h1>
          <p className="text-xs text-white/70 mt-1">
            Voice-first AI registration assistant
          </p>
        </div>
        <div className="flex items-center gap-2">
          {sessionId ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-white/70">
                Live &middot; {sessionId}
              </span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-white/20" />
              <span className="text-xs text-white/50">Idle</span>
            </>
          )}
        </div>
      </header>

      {/* Main block — centered with x > y margin */}
      <div className="flex-1 overflow-hidden mx-10 mb-6 flex gap-6">
        {/* Left: Form — no border, just a container */}
        <div className="w-[45%] overflow-y-auto">
          <PatientForm register={register} watch={watch} getValues={getValues} phase={phase} onFieldEdit={updateField} />
        </div>

        {/* Right: Chatbox — bordered */}
        <div className="w-[55%] flex flex-col rounded-xl border border-white/10 overflow-hidden">
          {/* Chat header */}
          <div className="px-5 py-3 shrink-0 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Conversation</span>
            <span className="text-[10px] text-white/50 uppercase tracking-wider">
              {phase !== "greeting" ? phase.replace(/_/g, " ") : ""}
            </span>
          </div>

          {/* Chat messages */}
          <div className="flex-1 overflow-hidden">
            <ConversationPanel messages={messages} isProcessing={isProcessing} onQuickReply={handleQuickReply} />
          </div>

          {/* Voice bar */}
          <div className="border-t border-white/10">
            <ConversationBar
              sessionId={sessionId}
              isProcessing={isProcessing}
              onStartSession={startSession}
              onSendText={sendMessage}
              onSpeakResponse={speak}
              onCancelSpeech={cancelSpeech}
              isSpeaking={isSpeaking}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
