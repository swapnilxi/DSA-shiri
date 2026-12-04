"use client";

import type { FollowupReport } from "@/types/api";

export function FollowupReportDetails({ report }: { report: FollowupReport }) {
  return (
    <div className="mb-3 rounded-2xl border border-status-ok/30 bg-status-ok/10 p-4">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-status-ok">
          Follow-up mode report
        </p>
        <span className="text-sm font-bold text-status-ok">
          {report.understanding_score.toFixed(0)}
          <span className="text-xs text-text-muted">/100 depth</span>
        </span>
      </div>
      <p className="text-sm text-status-ok leading-relaxed mb-3">
        {report.overall_assessment}
      </p>

      {report.strengths?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-status-ok mb-1.5">
            Strengths after follow-up
          </p>
          <ul className="space-y-1">
            {report.strengths.map((item, index) => (
              <li key={index} className="flex gap-2 text-xs text-status-ok">
                <span className="text-status-ok shrink-0">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.remaining_gaps?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-status-warn mb-1.5">
            Remaining gaps
          </p>
          <ul className="space-y-1">
            {report.remaining_gaps.map((item, index) => (
              <li key={index} className="flex gap-2 text-xs text-text-primary">
                <span className="text-status-warn shrink-0">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.turns && report.turns.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-text-secondary">
            Follow-up turns
          </p>
          {report.turns.map((turn) => (
            <div
              key={turn.round}
              className="rounded-xl border border-border-subtle bg-surface-0/50 p-3"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-accent">
                  Round {turn.round}
                </span>
                <span className="text-xs text-text-muted">
                  {turn.understanding_score.toFixed(0)}/100
                </span>
              </div>
              <p className="text-xs text-accent-bright leading-relaxed mb-2">
                {turn.interviewer_prompt}
              </p>
              <p className="text-xs text-text-primary italic leading-relaxed mb-2">
                &ldquo;{turn.candidate_answer}&rdquo;
              </p>
              <p className="text-xs text-status-ok leading-relaxed">
                {turn.coach_feedback}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
