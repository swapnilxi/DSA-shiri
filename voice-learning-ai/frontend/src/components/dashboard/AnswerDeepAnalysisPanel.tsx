"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { api, type AnalyseAnswerResponse } from "@/lib/api";
import { renderMiniLesson } from "@/lib/markdown";
import type { SessionResponse } from "@/types/api";

export function AnswerDeepAnalysisPanel({ response }: { response: SessionResponse }) {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<AnalyseAnswerResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (result) return;
    setLoading(true);
    setError(null);
    try {
      const model = localStorage.getItem("selectedModel") || undefined;
      const res = await api.analyseAnswer(
        response.question_id,
        response.transcript || "",
        {
          technical_correctness: response.technical_correctness,
          depth_completeness: response.depth_completeness,
          communication_clarity: response.communication_clarity,
          problem_solving: response.problem_solving,
          total: response.total,
        },
        model,
      );
      setResult(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleToggle}
        disabled={loading}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
          result
            ? "bg-accent/30 border-accent/35 text-accent hover:bg-accent/50"
            : "bg-surface-2 border-border-default text-text-secondary hover:border-accent/35 hover:text-accent"
        } disabled:opacity-50`}
      >
        {loading ? (
          <>
            <span className="w-3 h-3 border border-accent/50 border-t-transparent rounded-full animate-spin" />
            Analysing…
          </>
        ) : (
          <>
            <BrainCircuit size={12} />
            Analyse More{open ? " ▲" : " ▼"}
          </>
        )}
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {error && (
            <p className="text-xs text-status-error bg-status-error/10 border border-status-error/25 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {loading && (
            <div className="flex items-center gap-2 text-accent text-xs py-2">
              <div className="w-3 h-3 border border-accent/50 border-t-transparent rounded-full animate-spin" />
              Analysing your answer in depth…
            </div>
          )}
          {result && (
            <>
              <div className="bg-status-ok/10 border border-status-ok/30 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-status-ok mb-1.5 flex items-center gap-1">
                  <CheckCircle2 size={11} /> What you got right
                </p>
                <p className="text-xs text-status-ok leading-relaxed">
                  {result.what_you_got_right}
                </p>
              </div>

              {result.key_gaps.length > 0 && (
                <div className="bg-status-error/10 border border-status-error/30 rounded-xl px-4 py-3">
                  <p className="text-xs font-semibold text-status-error mb-1.5 flex items-center gap-1">
                    <AlertTriangle size={11} /> Key gaps
                  </p>
                  <ul className="space-y-1">
                    {result.key_gaps.map((g, j) => (
                      <li key={j} className="flex gap-2 text-xs text-status-error">
                        <span className="text-status-error shrink-0">•</span>
                        {g}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.misconceptions.length > 0 && (
                <div className="bg-gold/10 border border-gold/25 rounded-xl px-4 py-3">
                  <p className="text-xs font-semibold text-gold mb-1.5 flex items-center gap-1">
                    <XCircle size={11} /> Misconceptions to correct
                  </p>
                  <ul className="space-y-1">
                    {result.misconceptions.map((m, j) => (
                      <li key={j} className="flex gap-2 text-xs text-gold">
                        <span className="text-gold shrink-0">•</span>
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="bg-accent/25 border border-accent/25 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-accent mb-2 flex items-center gap-1">
                  <BookOpen size={11} /> Mini Lesson
                </p>
                <div className="space-y-1">{renderMiniLesson(result.mini_lesson)}</div>
              </div>

              <div className="bg-accent/20 border border-accent/25 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-accent mb-1.5 flex items-center gap-1">
                  <Lightbulb size={11} /> Stronger answer outline
                </p>
                <p className="text-xs text-accent-bright leading-relaxed">
                  {result.stronger_answer_outline}
                </p>
              </div>

              {result.next_steps.length > 0 && (
                <div className="bg-gold/10 border border-gold/20 rounded-xl px-4 py-3">
                  <p className="text-xs font-semibold text-gold mb-1.5 flex items-center gap-1">
                    <TrendingUp size={11} /> Next steps
                  </p>
                  <ol className="space-y-1">
                    {result.next_steps.map((s, j) => (
                      <li key={j} className="flex gap-2 text-xs text-gold">
                        <span className="shrink-0 w-4 h-4 rounded-full bg-gold/20 text-gold text-xs flex items-center justify-center font-bold">
                          {j + 1}
                        </span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
