"use client";

import {
  BarChart2,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Target,
} from "lucide-react";
import type { SessionAnalysis } from "@/types/api";
import { ReadinessBadge } from "./ReadinessBadge";

export interface SessionInlineAnalysisProps {
  state: "idle" | "loading" | "done" | "error";
  analysis: SessionAnalysis | null;
  error: string;
  onOpenFullReport: () => void;
}

export function SessionInlineAnalysis({
  state,
  analysis,
  error,
  onOpenFullReport,
}: SessionInlineAnalysisProps) {
  if (state !== "done" && state !== "error") return null;

  return (
    <div className="border-t border-border-subtle/60 bg-surface-0/40 px-4 py-3">
      {state === "error" && <p className="text-xs text-status-error">{error}</p>}
      {state === "done" && analysis && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1.5 text-xs text-gold font-semibold">
              <Sparkles size={12} /> AI Evaluation
            </span>
            <ReadinessBadge value={analysis.readiness} />
          </div>
          <p className="text-xs text-text-primary leading-relaxed">
            {analysis.summary}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.strengths.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-status-ok mb-1.5 flex items-center gap-1">
                  <CheckCircle2 size={11} /> Strengths
                </p>
                <ul className="space-y-1">
                  {analysis.strengths.slice(0, 3).map((str, i) => (
                    <li
                      key={i}
                      className="text-xs text-text-secondary flex items-start gap-1.5"
                    >
                      <span className="text-status-ok mt-0.5 shrink-0">•</span>
                      {str}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {analysis.weak_areas.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-status-error mb-1.5 flex items-center gap-1">
                  <Target size={11} /> Weak Areas
                </p>
                <ul className="space-y-1">
                  {analysis.weak_areas.slice(0, 3).map((w, i) => (
                    <li
                      key={i}
                      className="text-xs text-text-secondary flex items-start gap-1.5"
                    >
                      <span className="text-status-error mt-0.5 shrink-0">•</span>
                      {w.topic} — {w.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {analysis.learning_plan.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-accent mb-1.5 flex items-center gap-1">
                <BarChart2 size={11} /> Learning Plan
              </p>
              <div className="flex flex-wrap gap-2">
                {analysis.learning_plan.slice(0, 4).map((lp, i) => (
                  <span
                    key={i}
                    className="text-xs bg-accent/30 border border-accent/25 text-accent rounded-lg px-2 py-1"
                  >
                    {lp.priority}. {lp.action}
                  </span>
                ))}
              </div>
            </div>
          )}
          <button
            onClick={onOpenFullReport}
            className="text-xs text-accent hover:text-accent flex items-center gap-1 transition-colors"
          >
            Full detailed feedback <ExternalLink size={11} />
          </button>
        </div>
      )}
    </div>
  );
}
