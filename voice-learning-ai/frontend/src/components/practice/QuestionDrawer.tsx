"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import { api } from "@/lib/api";
import type { Question } from "@/types/api";
import { DifficultyFilter } from "./DifficultyFilter";
import { ProblemSearch } from "./ProblemSearch";

export interface QuestionDrawerProps {
  open: boolean;
  currentQuestionId: number;
  onClose: () => void;
  onSelectQuestion: (questionId: number) => void;
}

const pageSize = 20;

export function QuestionDrawer({ open, currentQuestionId, onClose, onSelectQuestion }: QuestionDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [visibleCount, setVisibleCount] = useState(pageSize);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  useEffect(() => {
    if (!open || questions) return;
    let cancelled = false;
    setLoadFailed(false);
    api.listAllQuestions().then((result) => {
      if (!cancelled) setQuestions(result);
    }).catch(() => {
      if (!cancelled) setLoadFailed(true);
    });
    return () => { cancelled = true; };
  }, [open, questions, retry]);

  const needle = search.trim().toLowerCase();
  const filtered = (questions ?? []).filter((question) =>
    (!difficulty || question.difficulty === difficulty) &&
    (!needle || [question.question, question.topic, question.category].some((value) => value?.toLowerCase().includes(needle)))
  );

  return (
    <dialog
      ref={dialog}
      className="arena-drawer"
      aria-labelledby="question-library-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="arena-sheet-content">
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 py-3">
          <div>
            <h2 id="question-library-title" className="text-xl font-semibold tracking-tight">Question library</h2>
            {questions && <p className="text-sm text-text-muted" role="status">{filtered.length} of {questions.length} problems</p>}
          </div>
          <button type="button" onClick={onClose} className="arena-icon-button bg-surface-2" aria-label="Close question library">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="grid shrink-0 gap-2.5 border-b border-border-subtle px-5 pb-4">
          <ProblemSearch value={search} onChange={(value) => { setVisibleCount(pageSize); setSearch(value); }} />
          <DifficultyFilter value={difficulty} onChange={(value) => { setVisibleCount(pageSize); setDifficulty(value); }} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3" aria-busy={!questions && !loadFailed}>
          {loadFailed ? (
            <div className="grid justify-items-start gap-2 p-4">
              <p>Couldn&apos;t load the question library.</p>
              <button type="button" className="arena-action" onClick={() => setRetry((value) => value + 1)}>Try again</button>
            </div>
          ) : !questions ? (
            <p className="p-4 text-text-muted" role="status">Loading questions…</p>
          ) : !filtered.length ? (
            <p className="p-4 text-text-muted">No questions match these filters.</p>
          ) : (
            <>
              {filtered.slice(0, visibleCount).map((question) => {
                const current = question.id === currentQuestionId;
                return (
                  <button
                    key={question.id}
                    type="button"
                    aria-current={current ? "page" : undefined}
                    className="arena-drawer-row"
                    onClick={() => { onClose(); if (!current) onSelectQuestion(question.id); }}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block line-clamp-2 font-medium leading-snug">{question.question}</span>
                      <span className="mt-1 block text-sm text-text-muted">{question.topic} · {question.difficulty}</span>
                    </span>
                    {current ? <Check size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                  </button>
                );
              })}
              {visibleCount < filtered.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + pageSize)}
                  className="arena-action mx-auto mt-3 flex"
                >Show more questions</button>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
