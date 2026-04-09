"use client";

import { useRef, useCallback, useState } from "react";

interface UseTTSReturn {
  isSpeaking: boolean;
  speak: (text: string) => void;
  cancel: () => void;
}

// Hook for text-to-speech — makes the AI's replies audible using the browser's built-in speech engine.
// Provides speak() to say text out loud and cancel() to stop speaking.
export function useTTS(): UseTTSReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Speaks the given text out loud. Cancels any ongoing speech first to avoid overlap.
  const speak = useCallback((text: string) => {
    window.speechSynthesis.cancel(); // stop any ongoing speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.lang = "en-US";

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  // Immediately stops any ongoing speech (e.g. when the user starts talking)
  const cancel = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  return { isSpeaking, speak, cancel };
}
