"use client";

import { useCallback, useRef } from "react";

/**
 * Reusable Web Audio API player for base64 WAV/PCM blobs and ArrayBuffers.
 */
export function useAudioPlayer() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    return audioCtxRef.current;
  }, []);

  const playBuffer = useCallback(
    async (buf: ArrayBuffer) => {
      const ctx = getContext();
      const decoded = await ctx.decodeAudioData(buf.slice(0));
      await new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        source.onended = () => resolve();
        source.start(0);
      });
    },
    [getContext],
  );

  const playBase64 = useCallback(
    (audioB64: string | null | undefined) => {
      if (!audioB64) return;
      try {
        const bytes = Uint8Array.from(atob(audioB64), (c) => c.charCodeAt(0));
        void playBuffer(bytes.buffer);
      } catch {
        // Ignore malformed or blocked audio playback.
      }
    },
    [playBuffer],
  );

  return { playBuffer, playBase64 };
}
