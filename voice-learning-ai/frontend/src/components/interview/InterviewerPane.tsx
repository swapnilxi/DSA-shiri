"use client";

import { Loader2, AudioLines } from "lucide-react";
import { Waveform } from "./Waveform";

export interface CurrentQuestionInfo {
  text: string;
  index: number;
  total: number;
  difficulty: string;
}

export interface InterviewerPaneProps {
  isSpeaking: boolean;
  connected: boolean;
  currentQ: CurrentQuestionInfo | null;
  followUpMode: boolean;
  followUpRound: number | null;
  spokenText: string;
}

export function InterviewerPane({
  isSpeaking,
  connected,
  currentQ,
  followUpMode,
  followUpRound,
  spokenText,
}: InterviewerPaneProps) {
  return (
    <div className="interview-pane min-w-0 space-y-4 bg-surface-1/80">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-semibold">
          <AudioLines size={19} aria-hidden="true" className="text-accent" /> Nova
        </div>
        <Waveform active={isSpeaking} volume={0.6} color="#818cf8" />
      </div>

      {!currentQ && (
        <p className="mt-4 flex items-center gap-2 text-xs text-text-secondary">
          <Loader2 size={14} className="animate-spin text-accent" />
          {connected ? "Preparing your first question..." : "Connecting to the interviewer..."}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 empty:hidden">
        {followUpMode && (
          <span className="rounded-full bg-status-ok/10 border border-status-ok/30 px-3 py-1 text-xs font-semibold text-status-ok shadow-sm">
            Follow-up mode
          </span>
        )}
        {followUpRound !== null && followUpRound > 0 && (
          <span className="rounded-full bg-accent/10 border border-accent/25 px-3 py-1 text-xs font-semibold text-accent shadow-sm">
            Probe Round {followUpRound}
          </span>
        )}
      </div>

      {currentQ && (
        <div className="rounded-2xl border border-border-subtle bg-surface-0 p-4 text-base leading-relaxed">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
              Current Question
            </p>
            <span
              className={`px-2 py-0.2 rounded-md text-[11px] font-semibold ${
                currentQ.difficulty === "Hard"
                  ? "bg-status-error/10 border border-status-error/30 text-status-error"
                  : currentQ.difficulty === "Medium"
                    ? "bg-status-warn/10 border border-status-warn/30 text-status-warn"
                    : "bg-status-ok/10 border border-status-ok/30 text-status-ok"
              }`}
            >
              {currentQ.difficulty}
            </span>
          </div>
          <p className="font-medium text-text-primary">{currentQ.text}</p>
        </div>
      )}

      {spokenText && (
        <div className="rounded-2xl border border-border-subtle bg-surface-2/60 p-4 text-sm leading-relaxed text-text-secondary">
          <p className="text-[10px] uppercase font-bold tracking-wider text-accent mb-1">
            Interviewer Speaking
          </p>
          <p>{spokenText}</p>
        </div>
      )}
    </div>
  );
}
