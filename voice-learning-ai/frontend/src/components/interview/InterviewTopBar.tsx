"use client";

import { PhoneOff } from "lucide-react";
import { formatElapsedTime } from "@/lib/constants";

export interface InterviewTopBarProps {
  topic: string;
  currentQuestionIndex?: number;
  totalQuestions?: number;
  elapsedSeconds: number;
  onRequestEnd: () => void;
}

export function InterviewTopBar({
  topic, currentQuestionIndex, totalQuestions, elapsedSeconds, onRequestEnd,
}: InterviewTopBarProps) {
  return (
    <header className="interview-toolbar app-muted-material flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle">
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold">{topic}</h1>
        <p className="text-sm text-text-muted">
          {currentQuestionIndex !== undefined && totalQuestions !== undefined
            ? `Question ${currentQuestionIndex + 1} of ${totalQuestions}`
            : "Voice interview"}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span aria-label="Elapsed time" className="text-sm tabular-nums text-text-secondary">{formatElapsedTime(elapsedSeconds)}</span>
        <button type="button" onClick={onRequestEnd} className="app-control flex items-center gap-1.5 rounded-xl bg-status-error/10 px-3 text-sm font-semibold text-status-error">
          <PhoneOff size={16} aria-hidden="true" /> End
        </button>
      </div>
    </header>
  );
}
