"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface VoiceControlsProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onSendText: (text: string) => void;
  transcript: string;
}

// Alternative voice + text input controls (text input box + mic button).
// Provides both a typed input and a voice button for interacting with the agent.
export function VoiceControls({
  isListening,
  isSpeaking,
  isProcessing,
  onStartListening,
  onStopListening,
  onSendText,
  transcript,
}: VoiceControlsProps) {
  const [textInput, setTextInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Sends the typed text to the agent when the form is submitted (Enter key or Send button)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = textInput.trim();
    if (!text || isProcessing) return;
    setTextInput("");
    onSendText(text);
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Text input — always works */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          ref={inputRef}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Type your response here..."
          disabled={isProcessing}
          className="flex-1"
        />
        <Button type="submit" disabled={isProcessing || !textInput.trim()}>
          Send
        </Button>
      </form>

      {/* Voice controls */}
      <div className="flex items-center justify-center gap-3">
        <Button
          size="lg"
          variant={isListening ? "destructive" : "outline"}
          className={`h-12 w-12 rounded-full text-lg transition-all ${
            isListening ? "animate-pulse ring-4 ring-red-300" : ""
          }`}
          onClick={isListening ? onStopListening : onStartListening}
          disabled={isProcessing}
        >
          {isListening ? "⏹" : "🎤"}
        </Button>

        <p className="text-sm text-muted-foreground h-5">
          {isProcessing
            ? "Processing..."
            : isListening
              ? "Listening..."
              : isSpeaking
                ? "Agent speaking..."
                : "Or tap mic to speak"}
        </p>
      </div>

      {transcript && isListening && (
        <p className="text-xs text-muted-foreground italic text-center">
          &ldquo;{transcript}&rdquo;
        </p>
      )}
    </div>
  );
}
