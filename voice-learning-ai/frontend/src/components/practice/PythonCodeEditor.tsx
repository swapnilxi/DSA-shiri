"use client";

import { useCallback, useState } from "react";
import { ChevronDown, FileCode2, RefreshCw, Terminal } from "lucide-react";
import { api } from "@/lib/api";
import type { CodeSubmissionResponse, DsaSubmissionRecord } from "@/types/api";

export interface PythonCodeEditorProps {
  questionId: number;
  model: string;
  hintsUsed: number;
  initiallyOpen?: boolean;
  pastSubmissions: DsaSubmissionRecord[];
  onSubmissionSuccess: (
    result: CodeSubmissionResponse,
    record: DsaSubmissionRecord,
  ) => void;
}

export function PythonCodeEditor({
  questionId,
  model,
  hintsUsed,
  initiallyOpen = true,
  pastSubmissions,
  onSubmissionSuccess,
}: PythonCodeEditorProps) {
  const [open, setOpen] = useState(initiallyOpen);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CodeSubmissionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitCode = useCallback(async () => {
    const trimmed = code.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.submitPythonCode(questionId, trimmed, {
        hints_used: hintsUsed,
        model: model || undefined,
      });
      setResult(res);
      const record: DsaSubmissionRecord = {
        id: res.submission_id,
        question_id: questionId,
        code: trimmed,
        language: "python",
        status: res.evaluation.status,
        efficiency_score: res.evaluation.efficiency_score,
        correctness_score: res.evaluation.correctness_score,
        xp_earned: res.xp_earned,
        feedback: res.evaluation.feedback,
        time_complexity: res.evaluation.time_complexity,
        space_complexity: res.evaluation.space_complexity,
        strengths: res.evaluation.strengths,
        edge_cases: res.evaluation.edge_cases,
        optimizations: res.evaluation.optimizations,
        submitted_at: new Date().toISOString(),
        next_review_at: undefined,
      };
      onSubmissionSuccess(res, record);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }, [code, hintsUsed, model, onSubmissionSuccess, questionId, submitting]);

  return (
    <div className="arena-surface overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/50 sm:px-6"
      >
        <div className="flex items-center gap-3">
          <div className="arena-hero-icon">
            <Terminal size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-text-primary">
                Python editor
              </p>
              {pastSubmissions.length > 0 && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    pastSubmissions[0].status === "accepted"
                      ? "bg-[#34C759]/15 border-[#34C759]/30 text-status-ok"
                      : "bg-[#FF9500]/15 border-[#FF9500]/30 text-status-warn"
                  }`}
                >
                  {pastSubmissions[0].status === "accepted"
                    ? "Accepted"
                    : "Needs Revision"}
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted">
              Get feedback on correctness and complexity
            </p>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`text-text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-border-subtle p-3 sm:p-5">
          <div className="arena-editor overflow-hidden rounded-xl border border-border-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-2 px-3 py-2">
              <label htmlFor="arena-solution" className="flex items-center gap-2 font-mono text-sm text-text-secondary">
                <FileCode2 size={16} aria-hidden="true" />
                solution.py
              </label>
              <button
                onClick={submitCode}
                disabled={!code.trim() || submitting}
                className="arena-action arena-action-primary"
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> Reviewing…
                  </>
                ) : (
                  <>Review solution</>
                )}
              </button>
            </div>
            <textarea
              id="arena-solution"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void submitCode();
                }
              }}
              placeholder="# Write your solution here"
              rows={8}
              spellCheck={false}
              className="block w-full resize-y bg-transparent p-4 font-mono leading-relaxed text-text-primary placeholder:text-text-muted focus-visible:outline-offset-[-2px]"
            />
          </div>

          {code.trim() && (
            <button type="button" onClick={() => setCode("")} className="arena-action">
              Clear editor
            </button>
          )}

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-status-error text-xs">
              {error}
            </div>
          )}

          {result && (
            <div
              role="status"
              className={`p-4 rounded-2xl border ${
                result.evaluation.status === "accepted"
                  ? "bg-[#34C759]/10 border-[#34C759]/30"
                  : "bg-[#FF9500]/10 border-[#FF9500]/30"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-text-primary">
                  {result.evaluation.status === "accepted"
                    ? "✅ Solution Accepted"
                    : "⚠️ Needs Revision"}
                </span>
                <div className="flex gap-2 text-xs">
                  <span className="font-semibold text-text-primary">
                    +{result.xp_earned} XP
                  </span>
                </div>
              </div>
              <p className="text-xs text-text-primary leading-relaxed">
                {result.evaluation.feedback}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <span className="max-w-full break-words rounded-lg bg-surface-2 px-2.5 py-1 font-mono">
                  Time: {result.evaluation.time_complexity}
                </span>
                <span className="max-w-full break-words rounded-lg bg-surface-2 px-2.5 py-1 font-mono">
                  Space: {result.evaluation.space_complexity}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
