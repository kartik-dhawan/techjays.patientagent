"use client";

import { useState, useRef, useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface UseSpeechReturn {
  isListening: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
}

// Hook for recording the user's voice and converting it to text.
// Opens the microphone, records audio, sends it to the backend for transcription,
// and calls onResult with the transcribed text when done.
export function useSpeech(onResult: (text: string) => void): UseSpeechReturn {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Opens the microphone and starts recording audio chunks
  const startListening = useCallback(() => {
    setTranscript("");
    chunksRef.current = [];

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
            ? "audio/webm;codecs=opus"
            : "audio/webm",
        });

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          // Stop all tracks to release mic
          stream.getTracks().forEach((t) => t.stop());

          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          if (blob.size < 1000) {
            // Too small — probably no actual speech
            setIsListening(false);
            return;
          }

          setTranscript("Transcribing...");

          try {
            const form = new FormData();
            form.append("file", blob, "recording.webm");

            console.log("[STT] Sending audio to backend...", blob.size, "bytes");
            const res = await fetch(`${API_URL}/transcribe`, {
              method: "POST",
              body: form,
              mode: "cors",
            });

            if (!res.ok) {
              const errText = await res.text();
              console.error("[STT] Backend error:", res.status, errText);
              setTranscript("(transcription failed)");
              setIsListening(false);
              return;
            }

            const data = await res.json();
            const text = data.text?.trim();
            console.log("[STT] Transcribed:", text);

            if (text) {
              setTranscript(text);
              onResult(text);
            } else {
              setTranscript("(no speech detected)");
            }
          } catch (err) {
            console.error("[STT] Fetch error:", err);
            console.error("[STT] Target URL:", `${API_URL}/transcribe`);
            setTranscript("(transcription failed — is backend running on port 8000?)");
          } finally {
            setIsListening(false);
          }
        };

        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start(250); // collect data every 250ms
        setIsListening(true);
      })
      .catch((err) => {
        console.error("Mic access error:", err);
        alert("Microphone access denied. Please allow microphone in browser settings.");
        setIsListening(false);
      });
  }, [onResult]);

  // Stops the recording — this triggers onstop which sends the audio for transcription
  const stopListening = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return { isListening, transcript, startListening, stopListening };
}
