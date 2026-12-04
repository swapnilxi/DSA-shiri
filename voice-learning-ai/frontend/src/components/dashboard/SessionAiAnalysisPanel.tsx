"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ReadinessBadge } from "@/components/sessions/ReadinessBadge";
import { scoreColor } from "@/lib/constants";
import type { SessionAnalysis, SessionResponse } from "@/types/api";

export interface SessionAiAnalysisPanelProps {
  analysis: SessionAnalysis | null;
  loading: boolean;
  error: string;
  responses: SessionResponse[];
  onAnalyze: () => void;
}

export function SessionAiAnalysisPanel({
  analysis,
  loading,
  error,
  responses,
  onAnalyze,
}: SessionAiAnalysisPanelProps) {
  const [expandedQs, setExpandedQs] = useState<Set<number>>(new Set());

  function toggleQ(i: number) {
    setExpandedQs((prev) => {
      const n = new Set(prev);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });
  }

  return (
    <div className="bg-gradient-to-br from-accent/30 to-gold/20 border border-accent/25 rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-sm font-semibold text-accent-bright flex items-center gap-2">
            <Sparkles size={15} className="text-accent" /> AI Deep Analysis
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            {analysis
              ? "Full learning report generated"
              : "Get a detailed breakdown of what to study and improve"}
          </p>
        </div>
        <button
          onClick={onAnalyze}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-bright disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-medium transition-colors"
        >
          <Sparkles size={14} />
          {loading ? "Analysing…" : analysis ? "Regenerate" : "Generate Report"}
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-3 py-4 text-accent text-sm">
          <div className="w-4 h-4 border-2 border-accent/50 border-t-transparent rounded-full animate-spin shrink-0" />
          Reading all your answers and building a personalised learning plan…
        </div>
      )}

      {error && (
        <p className="text-sm text-status-error bg-status-error/10 border border-status-error/25 rounded-lg px-3 py-2 mt-2">
          {error}
        </p>
      )}

      {analysis && !loading && (
        <div className="space-y-4 mt-4">
          <div className="bg-surface-1/70 rounded-xl p-4 border border-border-default/50">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-text-secondary font-medium uppercase tracking-wide">
                Overall Verdict
              </span>
              <ReadinessBadge value={analysis.readiness} size="md" />
            </div>
            <p className="text-sm text-text-primary leading-relaxed">
              {analysis.summary}
            </p>
          </div>

          {analysis.strengths.length > 0 && (
            <div className="bg-status-ok/10 border border-status-ok/30 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-status-ok uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <CheckCircle2 size={13} /> Strengths
              </h3>
              <ul className="space-y-1.5">
                {analysis.strengths.map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-status-ok">
                    <span className="text-status-ok shrink-0">•</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.weak_areas.length > 0 && (
            <div className="bg-status-error/10 border border-status-error/30 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-status-error uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <AlertTriangle size={13} /> Areas to Improve
              </h3>
              <div className="space-y-4">
                {analysis.weak_areas.map((w, i) => (
                  <div key={i}>
                    <p className="text-sm font-semibold text-status-error mb-0.5">
                      {w.topic}
                    </p>
                    <p className="text-xs text-text-secondary mb-2">{w.reason}</p>
                    {w.study_topics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {w.study_topics.map((t, j) => (
                          <span
                            key={j}
                            className="px-2 py-0.5 bg-surface-2 border border-border-default rounded text-xs text-text-primary"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-accent bg-accent/40 border border-accent/25 rounded-lg px-3 py-2 flex gap-1.5">
                      <Lightbulb size={12} className="shrink-0 mt-0.5" />{" "}
                      {w.how_to_improve}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {analysis.learning_plan.length > 0 && (
            <div className="bg-accent/30 border border-accent/25 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-accent uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <TrendingUp size={13} /> Learning Plan
              </h3>
              <ol className="space-y-2">
                {analysis.learning_plan.map((p) => (
                  <li key={p.priority} className="flex gap-3 text-sm text-text-primary">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-accent text-accent-bright text-xs flex items-center justify-center font-bold">
                      {p.priority}
                    </span>
                    {p.action}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {analysis.per_question.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <BarChart2 size={13} /> Per-Question Breakdown
              </h3>
              <div className="space-y-2">
                {analysis.per_question.map((pq) => {
                  const resp = responses[pq.index];
                  const open = expandedQs.has(pq.index);
                  return (
                    <div
                      key={pq.index}
                      className="bg-surface-1/70 border border-border-default/50 rounded-xl overflow-hidden"
                    >
                      <button
                        onClick={() => toggleQ(pq.index)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-2/50 transition-colors text-left"
                      >
                        <span className="shrink-0 w-5 h-5 rounded-full bg-surface-3 text-xs flex items-center justify-center text-text-secondary font-bold">
                          {pq.index + 1}
                        </span>
                        <span className="flex-1 text-xs text-text-primary truncate">
                          {resp?.question ?? `Question ${pq.index + 1}`}
                        </span>
                        <span className={`shrink-0 text-xs font-bold ${scoreColor(pq.score)}`}>
                          {pq.score}/100
                        </span>
                        {open ? (
                          <ChevronDown size={13} className="shrink-0 text-text-muted" />
                        ) : (
                          <ChevronRight size={13} className="shrink-0 text-text-muted" />
                        )}
                      </button>
                      {open && (
                        <div className="px-4 pb-4 space-y-3 border-t border-border-subtle">
                          {pq.what_was_good && (
                            <div className="pt-3">
                              <p className="text-xs font-semibold text-status-ok mb-1">
                                What you got right
                              </p>
                              <p className="text-sm text-text-primary">
                                {pq.what_was_good}
                              </p>
                            </div>
                          )}
                          {pq.what_was_missing && (
                            <div>
                              <p className="text-xs font-semibold text-status-error mb-1">
                                What was missing
                              </p>
                              <p className="text-sm text-text-primary">
                                {pq.what_was_missing}
                              </p>
                            </div>
                          )}
                          {pq.ideal_outline && (
                            <div className="bg-accent/30 border border-accent/25 rounded-lg px-3 py-2.5">
                              <p className="text-xs font-semibold text-accent mb-1.5 flex items-center gap-1">
                                <BookOpen size={11} /> Ideal answer outline
                              </p>
                              <p className="text-xs text-accent-bright leading-relaxed">
                                {pq.ideal_outline}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
