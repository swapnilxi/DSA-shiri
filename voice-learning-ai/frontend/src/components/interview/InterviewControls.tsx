"use client";

import { Mic, RefreshCw, Send } from "lucide-react";

export interface InterviewControlsProps {
  connected: boolean;
  isRecording: boolean;
  isSubmitting: boolean;
  isInterviewerSpeaking: boolean;
  processingSeconds: number | null;
  status: string;
  followUpMode: boolean;
  hasLastScore: boolean;
  onReconnect: () => void;
  onRecord: () => void;
  onSubmit: () => void;
  onNextQuestion: () => void;
}

export function InterviewControls({
  connected, isRecording, isSubmitting, isInterviewerSpeaking, processingSeconds,
  status, followUpMode, hasLastScore, onReconnect, onRecord, onSubmit, onNextQuestion,
}: InterviewControlsProps) {
  const working = isSubmitting || processingSeconds !== null;
  const message = isRecording ? "Recording"
    : working ? "Reviewing your answer…"
    : status;

  return (
    <footer className="interview-control-bar app-muted-material shrink-0 border-t border-border-subtle">
      <p role="status" className="text-sm text-text-secondary">{message}</p>
      <div className="flex flex-wrap items-center gap-2">
        {!connected ? (
          <button type="button" onClick={onReconnect} className="app-primary-action">
            <RefreshCw size={16} aria-hidden="true" /> Reconnect
          </button>
        ) : isRecording ? (
          <button type="button" onClick={onSubmit} disabled={isSubmitting} className="app-primary-action">
            <Send size={16} aria-hidden="true" /> Submit answer
          </button>
        ) : (
          <button type="button" onClick={onRecord} disabled={working || isInterviewerSpeaking} className="app-primary-action">
            <Mic size={18} aria-hidden="true" /> Record answer
          </button>
        )}
        {connected && followUpMode && hasLastScore && (
          <button
            type="button"
            onClick={onNextQuestion}
            disabled={isRecording || working || isInterviewerSpeaking}
            className="app-control rounded-xl border border-border-subtle bg-surface-2 px-3 text-sm font-semibold disabled:opacity-50"
          >
            Next question
          </button>
        )}
      </div>
    </footer>
  );
}
