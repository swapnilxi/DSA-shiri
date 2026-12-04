"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Lightbulb,
  TrendingUp,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import type { FaangFeedback, SessionResponse } from "@/types/api";

const FAANG_THRESHOLDS = {
  technical_correctness: { faang: 34, label: "Technical", max: 40, color: "bg-accent" },
  depth_completeness: { faang: 21, label: "Depth", max: 25, color: "bg-gold" },
  communication_clarity: { faang: 17, label: "Clarity", max: 20, color: "bg-status-ok" },
  problem_solving: { faang: 12, label: "Process", max: 15, color: "bg-gold" },
} as const;

const TIERS = [
  {
    min: 90,
    label: "Strong Hire",
    bg: "from-status-ok/20 to-status-ok/20",
    border: "border-status-ok/35",
    text: "text-status-ok",
    badge: "bg-status-ok/20 text-status-ok",
    bar: "bg-status-ok",
    companies: "Google L5+, Meta E5+, Apple ICT4+",
  },
  {
    min: 75,
    label: "Hire",
    bg: "from-accent/20 to-accent/20",
    border: "border-accent/35",
    text: "text-accent",
    badge: "bg-accent text-accent-bright",
    bar: "bg-accent",
    companies: "Google L4, Meta E4, Amazon SDE-II",
  },
  {
    min: 60,
    label: "Borderline",
    bg: "from-status-warn/20 to-gold/20",
    border: "border-status-warn/35",
    text: "text-status-warn",
    badge: "bg-status-warn/20 text-status-warn",
    bar: "bg-status-warn",
    companies: "Junior roles, mid-tier companies",
  },
  {
    min: 0,
    label: "Not Ready",
    bg: "from-status-error/20 to-status-error/20",
    border: "border-status-error/35",
    text: "text-status-error",
    badge: "bg-status-error/25 text-status-error",
    bar: "bg-status-error",
    companies: "Needs more preparation",
  },
];

function getTier(score: number) {
  return TIERS.find((t) => score >= t.min) ?? TIERS[TIERS.length - 1];
}

const DIM_META: Record<keyof typeof FAANG_THRESHOLDS, { label: string; color: string }> = {
  technical_correctness: { label: "Technical", color: "text-accent" },
  depth_completeness: { label: "Depth", color: "text-gold" },
  communication_clarity: { label: "Clarity", color: "text-status-ok" },
  problem_solving: { label: "Process", color: "text-gold" },
};

export function FaangPanel({
  sessionId,
  responses,
}: {
  sessionId: number;
  responses: SessionResponse[];
}) {
  const answered = responses.filter((r) => r.total != null);
  const [aiFeedback, setAiFeedback] = useState<FaangFeedback | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  if (answered.length === 0) return null;

  const avg = (key: keyof typeof FAANG_THRESHOLDS) =>
    answered.reduce((s, r) => s + ((r[key] as number) ?? 0), 0) / answered.length;

  const avgScore = answered.reduce((s, r) => s + r.total, 0) / answered.length;
  const tier = getTier(Math.round(avgScore));

  const dims = Object.entries(FAANG_THRESHOLDS) as [
    keyof typeof FAANG_THRESHOLDS,
    (typeof FAANG_THRESHOLDS)[keyof typeof FAANG_THRESHOLDS],
  ][];

  const gaps = dims
    .map(([key, cfg]) => ({ key, cfg, score: avg(key), gap: cfg.faang - avg(key) }))
    .filter((g) => g.gap > 0)
    .sort((a, b) => b.gap - a.gap);

  async function fetchAiFeedback() {
    setAiLoading(true);
    setAiError("");
    try {
      const model = localStorage.getItem("selectedModel") || undefined;
      const result = await api.faangFeedback(sessionId, model);
      setAiFeedback(result);
    } catch (e: unknown) {
      setAiError(
        e instanceof Error ? e.message : "Failed to generate AI feedback.",
      );
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className={`bg-gradient-to-br ${tier.bg} border ${tier.border} rounded-2xl p-5 mb-6`}>
      <div className="flex items-center gap-2 mb-4">
        <Building2 size={16} className={tier.text} />
        <h2 className={`text-sm font-bold ${tier.text}`}>FAANG Readiness</h2>
        <span className={`ml-auto px-3 py-1 rounded-full text-xs font-bold ${tier.badge}`}>
          {tier.label}
        </span>
      </div>

      <div className="mb-4">
        <div className="flex items-end justify-between mb-1.5">
          <span className="text-xs text-text-secondary">Your average</span>
          <span className={`text-2xl font-bold ${tier.text}`}>
            {Math.round(avgScore)}
            <span className="text-sm text-text-muted">/100</span>
          </span>
        </div>
        <div className="relative h-3 bg-surface-2 rounded-full overflow-hidden mb-1">
          <div
            className={`h-full rounded-full transition-all duration-700 ${tier.bar}`}
            style={{ width: `${Math.min(100, avgScore)}%` }}
          />
          {[60, 75, 90].map((t) => (
            <div
              key={t}
              className="absolute top-0 h-full w-px bg-surface-3/60"
              style={{ left: `${t}%` }}
            />
          ))}
        </div>
        <div className="flex text-[10px] text-text-muted px-0.5">
          <span className="flex-1">0</span>
          <span style={{ marginLeft: "calc(60% - 24px)" }}>60 Borderline</span>
          <span style={{ marginLeft: "calc(15% - 16px)" }}>75 Hire</span>
          <span className="ml-auto">90 Strong</span>
        </div>
        <p className="text-xs text-text-secondary mt-1.5">
          Matching roles:{" "}
          <span className="text-text-primary font-medium">{tier.companies}</span>
        </p>
      </div>

      <div className="mb-4 space-y-2.5">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2">
          Dimension breakdown vs FAANG bar
        </p>
        {dims.map(([key, cfg]) => {
          const score = avg(key);
          const pctYou = Math.min(100, (score / cfg.max) * 100);
          const pctFaang = Math.min(100, (cfg.faang / cfg.max) * 100);
          const passing = score >= cfg.faang;
          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-text-secondary">{cfg.label}</span>
                <div className="flex items-center gap-2 text-xs">
                  <span className={passing ? "text-status-ok font-semibold" : "text-status-error"}>
                    {score.toFixed(1)}/{cfg.max}
                  </span>
                  <span className="text-text-muted">min {cfg.faang}</span>
                </div>
              </div>
              <div className="relative h-2 bg-surface-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${cfg.color} opacity-90`}
                  style={{ width: `${pctYou}%` }}
                />
                <div
                  className="absolute top-0 h-full w-0.5 bg-white/40"
                  style={{ left: `${pctFaang}%` }}
                />
              </div>
            </div>
          );
        })}
        <p className="text-[10px] text-text-muted mt-0.5">
          White line = FAANG minimum threshold per dimension
        </p>
      </div>

      {gaps.length > 0 && !aiFeedback && (
        <div className="bg-black/20 rounded-xl p-4 mb-4">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2.5">
            Quick gap summary
          </p>
          <div className="space-y-2">
            {gaps.map(({ key, cfg, score }) => (
              <div key={key} className="flex gap-2 text-xs text-text-primary">
                <div className={`shrink-0 w-1.5 h-1.5 rounded-full ${cfg.color} mt-1.5`} />
                <span>
                  <span className="font-medium">{cfg.label}</span>
                  {" — "}
                  <span className="text-gold">
                    +{(cfg.faang - score).toFixed(1)} pts to FAANG bar
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {gaps.length === 0 && !aiFeedback && (
        <div className="flex items-center gap-2 bg-status-ok/10 border border-status-ok/30 rounded-xl px-4 py-3 mb-4">
          <CheckCircle2 size={14} className="text-status-ok shrink-0" />
          <p className="text-sm text-status-ok">All dimensions meet FAANG thresholds.</p>
        </div>
      )}

      {!aiFeedback && (
        <button
          onClick={fetchAiFeedback}
          disabled={aiLoading}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-gold/80 hover:bg-gold/90 disabled:opacity-50 disabled:cursor-not-allowed border border-gold/40 text-white transition-colors"
        >
          {aiLoading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
              Generating AI FAANG feedback…
            </>
          ) : (
            <>
              <Zap size={15} />
              Get AI FAANG Feedback
            </>
          )}
        </button>
      )}

      {aiError && (
        <p className="mt-3 text-xs text-status-error bg-status-error/10 border border-status-error/25 rounded-lg px-3 py-2">
          {aiError}
        </p>
      )}

      {aiFeedback && (
        <div className="space-y-4 mt-1">
          <div className="bg-black/30 border border-gold/25 rounded-xl px-4 py-3 flex items-start gap-2">
            <Zap size={14} className="text-gold shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-gold uppercase tracking-wide mb-0.5">
                Hiring Verdict
              </p>
              <p className="text-sm text-white font-medium leading-snug">
                {aiFeedback.hiring_verdict}
              </p>
            </div>
          </div>

          <div className="bg-black/20 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-1.5">
              Overall Impression
            </p>
            <p className="text-sm text-text-primary leading-relaxed">
              {aiFeedback.overall_impression}
            </p>
          </div>

          {aiFeedback.dimension_feedback && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                Dimension-by-Dimension
              </p>
              {(
                Object.entries(aiFeedback.dimension_feedback) as [
                  keyof typeof FAANG_THRESHOLDS,
                  typeof aiFeedback.dimension_feedback[keyof typeof FAANG_THRESHOLDS],
                ][]
              ).map(([key, fb]) => {
                const meta = DIM_META[key];
                return (
                  <div key={key} className="bg-black/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-xs font-bold ${meta.color} uppercase tracking-wide`}>
                        {meta.label}
                      </span>
                      <span
                        className={`ml-auto text-xs px-2 py-0.5 rounded-full font-semibold ${
                          fb.passed_bar
                            ? "bg-status-ok/10 text-status-ok"
                            : "bg-status-error/12 text-status-error"
                        }`}
                      >
                        {fb.passed_bar ? "✓ Passed bar" : "✗ Below bar"}
                      </span>
                    </div>
                    <p className="text-xs text-text-primary leading-relaxed mb-2">
                      {fb.assessment}
                    </p>
                    <div className="bg-black/20 rounded-lg px-3 py-2 mb-1.5">
                      <p className="text-xs text-status-error font-semibold mb-0.5">
                        Top gap
                      </p>
                      <p className="text-xs text-text-primary">{fb.top_gap}</p>
                    </div>
                    <div className="bg-black/20 rounded-lg px-3 py-2">
                      <p className="text-xs text-gold font-semibold mb-0.5">Fix</p>
                      <p className="text-xs text-text-primary">{fb.fix}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {aiFeedback.interview_specific_gaps?.length > 0 && (
            <div className="bg-status-error/10 border border-status-error/30 rounded-xl p-4">
              <p className="text-xs font-semibold text-status-error uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
                <AlertTriangle size={12} /> Specific Gaps From This Session
              </p>
              <ul className="space-y-1.5">
                {aiFeedback.interview_specific_gaps.map((gap, i) => (
                  <li key={i} className="flex gap-2 text-xs text-status-error">
                    <span className="text-status-error shrink-0 mt-0.5">•</span>
                    {gap}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aiFeedback.two_week_action_plan?.length > 0 && (
            <div className="bg-accent/30 border border-accent/25 rounded-xl p-4">
              <p className="text-xs font-semibold text-accent uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <TrendingUp size={12} /> Your 2-Week FAANG Action Plan
              </p>
              <div className="space-y-2">
                {aiFeedback.two_week_action_plan.map((item, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="shrink-0 text-xs font-bold text-accent w-20">
                      {item.day}
                    </span>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {item.action}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {aiFeedback.one_thing_to_do_today && (
            <div className="bg-gold/10 border border-gold/25 rounded-xl px-4 py-3 flex items-start gap-2">
              <Lightbulb size={14} className="text-gold shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-gold mb-0.5">Do This Today</p>
                <p className="text-sm text-gold leading-relaxed">
                  {aiFeedback.one_thing_to_do_today}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={fetchAiFeedback}
            disabled={aiLoading}
            className="text-xs text-text-muted hover:text-text-primary transition-colors disabled:opacity-40"
          >
            {aiLoading ? "Regenerating…" : "↻ Regenerate AI feedback"}
          </button>
        </div>
      )}
    </div>
  );
}
