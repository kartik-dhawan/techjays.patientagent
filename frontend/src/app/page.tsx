"use client";

import { usePatientFormLogic } from "@/hooks/use-patient-form-logic";
import { PatientForm } from "@/components/form/patient-form";
import { ConversationBar } from "@/components/ui/conversation-bar";
import { ConversationPanel } from "@/components/voice/conversation-panel";

// The main page of the app — shows the patient form on the left and the chat on the right.
// All logic lives in usePatientFormLogic; this component only handles layout.
export default function Home() {
  const { form, agent, tts, handleQuickReply } = usePatientFormLogic();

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
          {agent.sessionId ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-white/70">
                Live &middot; {agent.sessionId}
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
        {/* Left: Form — pure UI, all logic is in the hook */}
        <div className="w-[45%] overflow-y-auto">
          <PatientForm
            register={form.register}
            watch={form.watch}
            getValues={form.getValues}
            phase={agent.phase}
            onFieldEdit={agent.updateField}
          />
        </div>

        {/* Right: Chatbox — bordered */}
        <div className="w-[55%] flex flex-col rounded-xl border border-white/10 overflow-hidden">
          {/* Chat header */}
          <div className="px-5 py-3 shrink-0 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Conversation</span>
            <span className="text-[10px] text-white/50 uppercase tracking-wider">
              {agent.phase !== "greeting" ? agent.phase.replace(/_/g, " ") : ""}
            </span>
          </div>

          {/* Chat messages */}
          <div className="flex-1 overflow-hidden">
            <ConversationPanel
              messages={agent.messages}
              isProcessing={agent.isProcessing}
              onQuickReply={handleQuickReply}
            />
          </div>

          {/* Voice bar */}
          <div className="border-t border-white/10">
            <ConversationBar
              sessionId={agent.sessionId}
              isProcessing={agent.isProcessing}
              onStartSession={agent.startSession}
              onSendText={agent.sendMessage}
              onSpeakResponse={tts.speak}
              onCancelSpeech={tts.cancelSpeech}
              isSpeaking={tts.isSpeaking}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
