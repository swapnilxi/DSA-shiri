"use client";

import { Mic } from "lucide-react";
import { Waveform } from "./Waveform";

export interface CandidatePaneProps {
  isRecording: boolean;
  volume: number;
  transcript: string;
}

export function CandidatePane({
  isRecording,
  volume,
  transcript,
}: CandidatePaneProps) {
  return (
    <div className="interview-pane min-w-0 space-y-4 bg-surface-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold">
          <Mic size={19} aria-hidden="true" className={isRecording ? "text-status-error" : "text-accent"} /> Your answer
        </div>
        <Waveform active={isRecording} volume={volume} color="#34d399" />
      </div>
      {transcript && (
        <div className="rounded-2xl border border-border-subtle bg-surface-1 p-4 text-base leading-relaxed text-text-primary">
          <p className="text-[10px] uppercase font-bold not-italic tracking-wider text-status-ok mb-1">
            Live Transcript
          </p>
          &ldquo;{transcript}&rdquo;
        </div>
      )}
    </div>
  );
}
