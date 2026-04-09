"use client"

import * as React from "react"
import { Mic, ArrowUp, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { LiveWaveform } from "@/components/ui/live-waveform"
import { useVAD } from "@/hooks/use-vad"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

type AgentState = "disconnected" | "connecting" | "recording" | "processing" | "ready"

export interface ConversationBarProps {
  className?: string
  sessionId: string | null
  isProcessing: boolean
  onStartSession: () => Promise<string | null>
  onSendText: (text: string) => Promise<string | null>
  onSpeakResponse: (text: string) => void
  onCancelSpeech: () => void
  isSpeaking: boolean
}

// The bottom bar of the chat — handles mic button, recording, sending audio, and showing status.
// This is the main voice input interface that ties together recording, transcription, and the agent.
export const ConversationBar = React.forwardRef<HTMLDivElement, ConversationBarProps>(
  (
    {
      className,
      sessionId,
      isProcessing,
      onStartSession,
      onSendText,
      onSpeakResponse,
      onCancelSpeech,
      isSpeaking,
    },
    ref
  ) => {
    const [agentState, setAgentState] = React.useState<AgentState>("disconnected")
    const mediaRecorderRef = React.useRef<MediaRecorder | null>(null)
    const chunksRef = React.useRef<Blob[]>([])
    const streamRef = React.useRef<MediaStream | null>(null)

    // Takes the recorded audio blob, sends it to the backend for transcription (speech-to-text),
    // then sends the transcribed text to the AI agent, and speaks the AI's reply out loud.
    const transcribeAndSend = React.useCallback(
      async (blob: Blob) => {
        if (blob.size < 1000) {
          setAgentState("ready")
          return
        }

        setAgentState("processing")

        try {
          const form = new FormData()
          form.append("file", blob, "recording.webm")

          const res = await fetch(`${API_URL}/transcribe`, {
            method: "POST",
            body: form,
            mode: "cors",
          })

          if (!res.ok) {
            console.error("[STT] Transcription failed:", res.status)
            setAgentState("ready")
            return
          }

          const data = await res.json()
          const text = data.text?.trim()

          if (text) {
            const response = await onSendText(text)
            if (response) {
              onSpeakResponse(response)
            }
          }
        } catch (err) {
          console.error("[STT] Error:", err)
        } finally {
          setAgentState("ready")
        }
      },
      [onSendText, onSpeakResponse]
    )

    // Starts recording from the microphone. Cancels any ongoing speech first,
    // then opens a mic stream and begins collecting audio chunks.
    const startRecording = React.useCallback(async () => {
      onCancelSpeech()
      chunksRef.current = []

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamRef.current = stream

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
            ? "audio/webm;codecs=opus"
            : "audio/webm",
        })

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data)
        }

        mediaRecorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop())
          streamRef.current = null
          const blob = new Blob(chunksRef.current, { type: "audio/webm" })
          transcribeAndSend(blob)
        }

        mediaRecorderRef.current = mediaRecorder
        mediaRecorder.start(250)
        setAgentState("recording")
      } catch (err) {
        console.error("Mic access error:", err)
        setAgentState("ready")
      }
    }, [onCancelSpeech, transcribeAndSend])

    // Detects when the user starts talking while the AI is speaking.
    // Automatically stops the AI's speech and begins recording the user's voice.
    const handleInterrupt = React.useCallback(() => {
      if (agentState === "ready" && isSpeaking) {
        console.log("[VAD] Speech detected — interrupting agent")
        startRecording()
      }
    }, [agentState, isSpeaking, startRecording])

    useVAD({
      enabled: isSpeaking && agentState === "ready",
      threshold: 0.02,
      onSpeechDetected: handleInterrupt,
    })

    // When the mic button is clicked: if no session exists, creates one and plays the greeting.
    // If already connected, just starts recording.
    const handleMicClick = React.useCallback(async () => {
      if (agentState === "disconnected") {
        setAgentState("connecting")
        const greeting = await onStartSession()
        if (greeting) {
          onSpeakResponse(greeting)
          await startRecording()
        } else {
          setAgentState("disconnected")
        }
      } else if (agentState === "ready") {
        startRecording()
      }
    }, [agentState, onStartSession, onSpeakResponse, startRecording])

    // When the send button is clicked during recording: stops the recorder,
    // which triggers onstop -> transcribeAndSend (the audio gets processed).
    const handleSendClick = React.useCallback(() => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop()
      }
    }, [])

    // When the component is removed, stop any active mic streams to avoid leaking resources
    React.useEffect(() => {
      return () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop())
        }
      }
    }, [])

    const statusText = (() => {
      switch (agentState) {
        case "disconnected": return "tap mic to begin"
        case "connecting": return "connecting..."
        case "recording": return "recording... tap send when done"
        case "processing": return "processing..."
        case "ready": return isSpeaking ? "speaking... (talk to interrupt)" : "tap mic to speak"
        default: return ""
      }
    })()

    const isRecording = agentState === "recording"
    const isBusy = agentState === "processing" || agentState === "connecting"

    return (
      <div ref={ref} className={cn("flex w-full items-center gap-2 px-4 py-3", className)}>
        {/* Waveform / status area */}
        <div className="h-9 min-w-0 flex-1">
          <div className="flex h-full items-center rounded-lg bg-white/5 px-3">
            <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
              <LiveWaveform
                key={agentState === "disconnected" ? "idle" : "active"}
                active={isRecording}
                processing={isBusy}
                barWidth={3}
                barGap={1}
                barRadius={4}
                barColor="rgba(255,255,255,0.6)"
                fadeEdges={true}
                fadeWidth={24}
                sensitivity={1.8}
                smoothingTimeConstant={0.85}
                height={22}
                mode="static"
                className={cn(
                  "h-full w-full transition-opacity duration-300",
                  agentState === "disconnected" && "opacity-0"
                )}
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className={cn(
                  "text-[10px] uppercase tracking-[0.15em] whitespace-nowrap",
                  isRecording ? "text-white/30" : "text-white/50"
                )}>
                  {statusText}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Buttons container */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mic button */}
          <button
            onClick={handleMicClick}
            disabled={isBusy || isRecording}
            className={cn(
              "h-9 w-9 rounded-full flex items-center justify-center transition-all duration-200",
              isRecording
                ? "bg-red-500 text-white animate-pulse"
                : isBusy
                  ? "bg-white/5 text-white/30 cursor-not-allowed"
                  : "bg-white/10 text-white/70 hover:bg-white/15 hover:text-white cursor-pointer"
            )}
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          {/* Send button — slides in when recording */}
          <div className={cn(
            "overflow-hidden transition-all duration-200",
            isRecording ? "w-9 opacity-100" : "w-0 opacity-0"
          )}>
            <button
              onClick={handleSendClick}
              className="h-9 w-9 rounded-full flex items-center justify-center bg-white text-black hover:bg-white/90 transition-colors cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }
)

ConversationBar.displayName = "ConversationBar"
