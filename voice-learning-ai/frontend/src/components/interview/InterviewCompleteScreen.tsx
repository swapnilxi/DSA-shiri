"use client";

export interface InterviewCompleteScreenProps {
  finalScore: number;
  onViewReport: () => void;
}

export function InterviewCompleteScreen({
  finalScore,
  onViewReport,
}: InterviewCompleteScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-dvh bg-surface-0 text-text-primary gap-6">
      <div className="text-5xl font-bold text-status-ok">
        {finalScore.toFixed(0)}
        <span className="text-2xl text-text-secondary">/100</span>
      </div>
      <p className="text-xl text-text-primary">Session complete</p>
      <button
        onClick={onViewReport}
        className="app-primary-action"
      >
        View interview report
      </button>
    </div>
  );
}
