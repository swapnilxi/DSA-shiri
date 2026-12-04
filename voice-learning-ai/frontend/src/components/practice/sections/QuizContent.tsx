"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { QuizQuestion } from "./types";

export function QuizContent({
  initialQuestions,
  questionId,
  model,
}: {
  initialQuestions: QuizQuestion[];
  questionId: number;
  model: string;
}) {
  const [allQuestions, setAllQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [cursor, setCursor] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const total = allQuestions.length;
  const q = allQuestions[cursor];
  const selected = answers[cursor];
  const submitted = selected !== undefined;
  const isCorrect = submitted && selected === q.correct_index;

  const batchStart = Math.floor(cursor / 4) * 4;
  const batchEnd = Math.min(batchStart + 4, total) - 1;
  const batchSize = batchEnd - batchStart + 1;
  const batchAnswered = Array.from(
    { length: batchSize },
    (_, i) => answers[batchStart + i],
  ).filter((v) => v !== undefined).length;
  const batchCorrect = Array.from({ length: batchSize }, (_, i) => i).filter(
    (i) => answers[batchStart + i] === allQuestions[batchStart + i]?.correct_index,
  ).length;
  const batchComplete = batchAnswered === batchSize;
  const isLastBatch = batchEnd === total - 1;

  async function generateMore() {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await api.generatePracticeContent(questionId, "quiz", model || undefined);
      const newQs = res.content as QuizQuestion[];
      setAllQuestions((prev) => [...prev, ...newQs]);
      setCursor(total);
    } catch (e: unknown) {
      setMoreError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoadingMore(false);
    }
  }

  function dotColor(i: number) {
    if (answers[i] === undefined) return i === cursor ? "bg-[#0A84FF] scale-125" : "bg-white/20";
    return answers[i] === allQuestions[i].correct_index ? "bg-[#34C759]" : "bg-[#FF3B30]";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 bg-white/[0.04] p-1.5 rounded-2xl border border-white/[0.06]">
        <button
          onClick={() => setCursor((c) => c - 1)}
          disabled={cursor === 0}
          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.1] active:scale-95 disabled:opacity-20 disabled:pointer-events-none text-text-primary transition-all"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            {allQuestions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCursor(i)}
                className={`rounded-full transition-all duration-200 ${dotColor(i)} ${i === cursor ? "w-4 h-2" : "w-2 h-2"}`}
              />
            ))}
          </div>
          <span className="text-xs text-text-muted font-medium ml-2">
            Q{cursor + 1} of {total}
          </span>
        </div>

        <button
          onClick={() => setCursor((c) => c + 1)}
          disabled={cursor === total - 1 || !submitted}
          className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.1] active:scale-95 disabled:opacity-20 disabled:pointer-events-none text-text-primary transition-all"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
        <p className="text-sm font-semibold text-text-primary leading-relaxed">
          {q.question}
        </p>

        <div className="space-y-2">
          {q.options.map((opt, oi) => {
            let cls =
              "w-full text-left px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-medium transition-all duration-150 flex items-center justify-between ";
            if (!submitted) {
              cls +=
                "border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] active:scale-[0.99] text-text-primary";
            } else if (oi === q.correct_index) {
              cls +=
                "border-[#34C759]/40 bg-[#34C759]/15 text-[#34C759] font-semibold";
            } else if (oi === selected) {
              cls += "border-[#FF3B30]/40 bg-[#FF3B30]/15 text-[#FF3B30]";
            } else {
              cls += "border-white/[0.04] bg-white/[0.02] text-text-muted opacity-60";
            }
            return (
              <button
                key={oi}
                onClick={() => !submitted && setAnswers((a) => ({ ...a, [cursor]: oi }))}
                disabled={submitted}
                className={cls}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/[0.08] text-[10px] flex items-center justify-center font-mono opacity-80">
                    {String.fromCharCode(65 + oi)}
                  </span>
                  <span>{opt}</span>
                </div>
                {submitted && oi === q.correct_index && (
                  <CheckCircle2 size={16} className="text-[#34C759] shrink-0" />
                )}
                {submitted && oi === selected && oi !== q.correct_index && (
                  <XCircle size={16} className="text-[#FF3B30] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {submitted && (
          <div
            className={`flex gap-2.5 px-3.5 py-3 rounded-xl text-xs ${
              isCorrect
                ? "bg-[#34C759]/15 border border-[#34C759]/30 text-[#34C759]"
                : "bg-[#FF9500]/15 border border-[#FF9500]/30 text-[#FF9500]"
            }`}
          >
            <span className="shrink-0">{isCorrect ? "✓" : "💡"}</span>
            <span className="leading-relaxed">{q.explanation}</span>
          </div>
        )}
      </div>

      {batchComplete && isLastBatch && (
        <div className="space-y-3">
          <div
            className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
              batchCorrect === batchSize
                ? "bg-[#34C759]/15 border-[#34C759]/30 text-[#34C759]"
                : "bg-[#FF9500]/15 border-[#FF9500]/30 text-[#FF9500]"
            }`}
          >
            <span className="text-sm font-semibold">
              Round {Math.floor(batchEnd / 4) + 1} complete
            </span>
            <span className="text-base font-bold">
              {batchCorrect} / {batchSize}
            </span>
          </div>

          {moreError && <p className="text-xs text-[#FF3B30]">{moreError}</p>}
          <button
            onClick={generateMore}
            disabled={loadingMore}
            className="w-full flex items-center justify-center gap-2 py-3 border border-white/[0.15] bg-white/[0.05] hover:bg-white/[0.09] active:scale-[0.99] rounded-2xl text-xs font-semibold text-text-primary transition-all"
          >
            {loadingMore ? (
              <>
                <RefreshCw size={14} className="animate-spin" /> Generating Next Round…
              </>
            ) : (
              <>
                Generate 4 More Questions <ChevronRight size={14} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
