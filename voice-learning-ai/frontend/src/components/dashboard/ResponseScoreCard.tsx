"use client";

import { ExternalLink, MessageSquare, Mic } from "lucide-react";
import { scoreColor } from "@/lib/constants";
import type { FollowupReport, SessionResponse } from "@/types/api";
import { AnswerDeepAnalysisPanel } from "./AnswerDeepAnalysisPanel";
import { FollowupReportDetails } from "./FollowupReportDetails";

const DIMENSIONS: {
  key: keyof SessionResponse;
  label: string;
  color: string;
  max: number;
}[] = [
  { key: "technical_correctness", label: "Technical", color: "bg-accent", max: 40 },
  { key: "depth_completeness", label: "Depth", color: "bg-gold", max: 25 },
  { key: "communication_clarity", label: "Clarity", color: "bg-status-ok", max: 20 },
  { key: "problem_solving", label: "Process", color: "bg-gold", max: 15 },
];

function ScoreBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-surface-3 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-text-secondary w-12 text-right">
        {value}/{max}
      </span>
    </div>
  );
}

function difficultyBadge(d: string) {
  if (d === "Hard") return "bg-status-error/12 text-status-error";
  if (d === "Medium") return "bg-status-warn/10 text-status-warn";
  return "bg-status-ok/10 text-status-ok";
}

export function ResponseScoreCard({
  response,
  index,
}: {
  response: SessionResponse;
  index: number;
}) {
  const followupReport = response.followup_report as FollowupReport | null | undefined;

  return (
    <div className="bg-surface-1 border border-border-subtle rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2 min-w-0">
          <span className="shrink-0 w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center text-xs font-bold text-text-primary">
            {index + 1}
          </span>
          <div className="min-w-0">
            <button
              onClick={() => window.open(`/practice/${response.question_id}`, "_blank")}
              className="text-sm font-medium text-text-primary leading-snug hover:text-accent transition-colors text-left group"
            >
              {response.question}
              <ExternalLink
                size={10}
                className="inline ml-1 opacity-0 group-hover:opacity-60 transition-opacity"
              />
            </button>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-text-muted">{response.topic}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-xs font-medium ${difficultyBadge(response.difficulty)}`}
              >
                {response.difficulty}
              </span>
            </div>
          </div>
        </div>
        {response.total != null && (
          <span className={`shrink-0 text-xl font-bold ${scoreColor(response.total)}`}>
            {response.total}
            <span className="text-sm text-text-muted">/100</span>
          </span>
        )}
      </div>

      {response.transcript ? (
        <div className="flex gap-2 bg-surface-2/60 rounded-xl px-4 py-3 mb-3">
          <Mic size={14} className="shrink-0 mt-0.5 text-status-ok" />
          <p className="text-sm text-text-primary italic leading-relaxed">
            &ldquo;{response.transcript}&rdquo;
          </p>
        </div>
      ) : (
        <div className="flex gap-2 bg-surface-2/40 rounded-xl px-4 py-3 mb-3">
          <Mic size={14} className="shrink-0 mt-0.5 text-text-muted" />
          <p className="text-sm text-text-muted italic">No transcript recorded</p>
        </div>
      )}

      {response.total != null && (
        <div className="space-y-2 mb-3">
          {DIMENSIONS.map((d) => (
            <div key={d.key} className="grid grid-cols-[80px_1fr] items-center gap-2">
              <span className="text-xs text-text-muted">{d.label}</span>
              <ScoreBar value={response[d.key] as number} max={d.max} color={d.color} />
            </div>
          ))}
        </div>
      )}

      {response.llm_feedback && (
        <div className="flex gap-2 bg-accent/40 border border-accent/25 rounded-xl px-4 py-3 mb-3">
          <MessageSquare size={14} className="shrink-0 mt-0.5 text-accent" />
          <p className="text-sm text-accent-bright leading-relaxed">
            {response.llm_feedback}
          </p>
        </div>
      )}

      {followupReport && <FollowupReportDetails report={followupReport} />}

      {response.transcript && response.total != null && (
        <AnswerDeepAnalysisPanel response={response} />
      )}

      {response.total == null && (
        <p className="text-xs text-text-muted italic">This question was not scored.</p>
      )}
    </div>
  );
}
