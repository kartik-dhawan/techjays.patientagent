"use client";

import { useRef, useEffect, useCallback } from "react";

/**
 * Lightweight Voice Activity Detection using AudioContext volume levels.
 * When enabled, listens to the mic and fires onSpeechDetected when
 * volume exceeds the threshold — used to detect user interruptions.
 */
export function useVAD({
  enabled,
  threshold = 0.015,
  onSpeechDetected,
}: {
  enabled: boolean;
  threshold?: number;
  onSpeechDetected: () => void;
}) {
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);
  const firedRef = useRef(false);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    firedRef.current = false;
  }, []);

  useEffect(() => {
    if (!enabled) {
      cleanup();
      return;
    }

    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const audioCtx = new AudioContext();
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.3;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;
        firedRef.current = false;

        const dataArray = new Float32Array(analyser.fftSize);

        function checkVolume() {
          if (cancelled || !analyserRef.current) return;

          analyserRef.current.getFloatTimeDomainData(dataArray);

          // RMS volume
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i];
          }
          const rms = Math.sqrt(sum / dataArray.length);

          if (rms > threshold && !firedRef.current) {
            firedRef.current = true;
            onSpeechDetected();
            return; // stop monitoring — the recording flow takes over
          }

          rafRef.current = requestAnimationFrame(checkVolume);
        }

        rafRef.current = requestAnimationFrame(checkVolume);
      } catch (err) {
        console.warn("[VAD] Mic access error:", err);
      }
    }

    start();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, threshold, onSpeechDetected, cleanup]);
}
