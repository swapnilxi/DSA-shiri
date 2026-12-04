"use client";

import type { InterviewFollowupReport } from "@/hooks/useInterview";

export function FollowupReportCard({
  report,
}: {
  report: InterviewFollowupReport;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border-default bg-surface-1 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-status-ok">
          Follow-up report
        </span>
        <span className="text-lg font-bold text-status-ok">
          {report.understanding_score.toFixed(0)}
          <span className="text-xs text-text-muted">/100</span>
        </span>
      </div>
      <p className="text-sm leading-relaxed text-text-primary">
        {report.overall_assessment}
      </p>
    </div>
  );
}
