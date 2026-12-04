"use client";

import { useCallback, useEffect, useState } from "react";
import { Database, Download, FileText, RefreshCw } from "lucide-react";
import { Badge, Card, EmptyState } from "@/components/ui/Shell";
import { api } from "@/lib/api";
import { buildSimplePdf, downloadBlob } from "@/lib/export";
import type { Question } from "@/types/api";

const BOARD_CATS = [
  { id: "dsa", label: "DSA" },
  { id: "system_design", label: "System Design" },
  { id: "computer_vision", label: "Computer Vision" },
  { id: "real_life_scenario", label: "Real-Life Scenario" },
  { id: "large_scale_system", label: "Large Scale System" },
  { id: "leadership_behavioral", label: "Leadership / Behavioral" },
];

export function QuestionBankBoard() {
  const [boardCats, setBoardCats] = useState<Set<string>>(new Set());
  const [boardQuestions, setBoardQuestions] = useState<Question[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [boardError, setBoardError] = useState("");
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceSetNumber, setPracticeSetNumber] = useState<number | null>(null);
  const [cachedPracticeQuestions, setCachedPracticeQuestions] = useState<Question[]>([]);
  const [cachedPracticeSetNumber, setCachedPracticeSetNumber] = useState<number | null>(
    null,
  );

  const fetchBoard = useCallback(async (cats: Set<string>) => {
    setPracticeMode(false);
    setPracticeSetNumber(null);
    setBoardError("");
    setBoardLoading(true);
    try {
      const labels = BOARD_CATS.filter((c) => cats.has(c.id)).map((c) => c.label);
      setBoardQuestions(
        await api.getRandomQuestions(labels.length > 0 ? labels : undefined),
      );
    } catch (error: unknown) {
      setBoardError(
        error instanceof Error ? error.message : "Could not load questions.",
      );
    } finally {
      setBoardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (practiceMode) return;
    void fetchBoard(boardCats);
  }, [boardCats, fetchBoard, practiceMode]);

  function nextPracticeSetNumber() {
    const now = new Date();
    const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    const storageKey = "dailyPracticeSetCounter";
    let counter = { date: dateKey, count: 0 };
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { date?: string; count?: number };
        if (parsed.date === dateKey) {
          counter = { date: dateKey, count: parsed.count ?? 0 };
        }
      }
    } catch {
      /* start from zero */
    }
    counter.count += 1;
    localStorage.setItem(storageKey, JSON.stringify(counter));
    return counter.count;
  }

  async function fetchPracticeSet() {
    setBoardLoading(true);
    setBoardError("");
    try {
      const questions = await api.getPracticeSet();
      const setNum = nextPracticeSetNumber();
      setBoardQuestions(questions);
      setCachedPracticeQuestions(questions);
      setCachedPracticeSetNumber(setNum);
      setBoardCats(new Set());
      setPracticeMode(true);
      setPracticeSetNumber(setNum);
    } catch (error: unknown) {
      setPracticeMode(false);
      setPracticeSetNumber(null);
      setBoardError(
        error instanceof Error ? error.message : "Could not build the Practice Set.",
      );
    } finally {
      setBoardLoading(false);
    }
  }

  function practiceFilename(extension: "csv" | "pdf") {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = String(now.getFullYear()).slice(-2);
    return `Daily_practice_set_${day}_${month}_${year}_set_${
      practiceSetNumber ?? 1
    }.${extension}`;
  }

  function exportPracticeCSV() {
    const escape = (value: unknown) => {
      const text = String(value ?? "");
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const rows = boardQuestions.map((question, index) => [
      index + 1,
      question.practice_category ?? "",
      question.topic,
      question.question,
      question.difficulty,
      question.company ?? "General",
      question.category ?? "",
    ]);
    const csv = [
      [
        "number",
        "practice_category",
        "topic",
        "question",
        "difficulty",
        "company",
        "category",
      ],
      ...rows,
    ]
      .map((row) => row.map(escape).join(","))
      .join("\n");
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      practiceFilename("csv"),
    );
  }

  function exportPracticePDF() {
    const lines = [
      `Daily Practice Set ${practiceSetNumber ?? 1}`,
      "",
      ...boardQuestions.flatMap((question, index) => [
        `${index + 1}. [${question.practice_category ?? "Random"}] ${question.question}`,
        `   Topic: ${question.topic} | Difficulty: ${question.difficulty} | Company: ${question.company ?? "General"}`,
        "",
      ]),
    ];
    downloadBlob(buildSimplePdf(lines), practiceFilename("pdf"));
  }

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-1 mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-text-primary">Question bank</h2>
          <span className="text-xs text-text-muted">
            Browse, filter, and practice any saved question
          </span>
        </div>
      </div>

      <Card hover={false} className="!bg-surface-1/60">
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Database size={14} className="text-accent shrink-0" />
              <span className="text-sm font-semibold text-text-primary">
                Question bank
              </span>
              {boardQuestions.length > 0 && (
                <Badge variant="muted" size="sm">
                  {practiceMode ? `Practice set ${practiceSetNumber}` : "10 random"}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {practiceMode && boardQuestions.length === 10 && (
                <>
                  <button
                    type="button"
                    onClick={exportPracticeCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-2 px-2.5 py-1.5 text-xs text-text-secondary transition-colors hover:bg-surface-3 hover:text-text-primary"
                  >
                    <Download size={11} />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={exportPracticePDF}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-2 px-2.5 py-1.5 text-xs text-text-secondary transition-colors hover:bg-surface-3 hover:text-text-primary"
                  >
                    <FileText size={11} />
                    PDF
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  practiceMode ? fetchPracticeSet() : fetchBoard(boardCats)
                }
                disabled={boardLoading}
                className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-3 hover:text-accent disabled:opacity-40"
                title="Refresh"
              >
                <RefreshCw
                  size={14}
                  className={boardLoading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (practiceMode) {
                  setPracticeMode(false);
                  setPracticeSetNumber(null);
                  void fetchBoard(new Set());
                } else if (cachedPracticeQuestions.length > 0) {
                  setBoardQuestions(cachedPracticeQuestions);
                  setPracticeSetNumber(cachedPracticeSetNumber);
                  setBoardCats(new Set());
                  setPracticeMode(true);
                } else {
                  void fetchPracticeSet();
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                practiceMode
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border-subtle bg-surface-2 text-text-secondary hover:border-accent/30 hover:text-accent"
              }`}
            >
              Practice set
            </button>
            {BOARD_CATS.map((cat) => {
              const active = boardCats.has(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setPracticeMode(false);
                    setPracticeSetNumber(null);
                    setBoardCats((p) => {
                      const n = new Set(p);
                      n.has(cat.id) ? n.delete(cat.id) : n.add(cat.id);
                      return n;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-accent/40 bg-accent/10 text-accent"
                      : "border-border-subtle bg-surface-2 text-text-secondary hover:border-border-default hover:text-text-primary"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
            {(boardCats.size > 0 || practiceMode) && (
              <button
                type="button"
                onClick={() => {
                  setPracticeMode(false);
                  setPracticeSetNumber(null);
                  setBoardCats(new Set());
                  void fetchBoard(new Set());
                }}
                className="rounded-lg p-1 text-text-muted hover:text-text-secondary"
                title="Clear filters"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  className="rounded-full border border-current"
                >
                  <path
                    d="M3 3l6 6M9 3L3 9"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>

          {boardError && (
            <div className="rounded-xl border border-status-error/30 bg-status-error/5 px-3 py-2">
              <p className="text-xs text-status-error">{boardError}</p>
            </div>
          )}

          {boardLoading ? (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl border border-border-subtle bg-surface-2 animate-pulse"
                />
              ))}
            </div>
          ) : boardQuestions.length === 0 ? (
            <EmptyState
              icon="database"
              title="No questions in the bank yet"
              description={
                boardCats.size > 0
                  ? "Try clearing the category filter."
                  : "Generate and save some questions first."
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {boardQuestions.map((q, i) => (
                <div
                  key={q.id}
                  onClick={() => window.open(`/practice/${q.id}`, "_blank")}
                  className="group flex items-start gap-3 rounded-xl border border-border-subtle bg-surface-2/80 p-4 transition-colors hover:border-accent/30 hover:bg-surface-2 cursor-pointer"
                >
                  <span className="shrink-0 mt-0.5 text-xs font-mono text-text-muted">
                    {i + 1}.
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {q.category && (
                        <Badge variant="gold" size="sm">
                          {q.category}
                        </Badge>
                      )}
                      {practiceMode && q.practice_category && (
                        <Badge variant="warn" size="sm">
                          {q.practice_category}
                        </Badge>
                      )}
                      <Badge variant="accent" size="sm" className="truncate max-w-[140px]">
                        {q.topic}
                      </Badge>
                      <Badge
                        variant={
                          q.difficulty === "Easy"
                            ? "ok"
                            : q.difficulty === "Medium"
                              ? "gold"
                              : "error"
                        }
                        size="sm"
                      >
                        {q.difficulty}
                      </Badge>
                    </div>
                    <p className="text-sm text-text-primary leading-snug line-clamp-2">
                      {q.question}
                    </p>
                    <div className="mt-2 flex items-center gap-1 text-xs text-text-muted group-hover:text-accent transition-colors">
                      Open in practice
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M5 12h14M13 5l7 7-7 7"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {boardQuestions.length > 0 && (
            <button
              type="button"
              onClick={() =>
                practiceMode ? fetchPracticeSet() : fetchBoard(boardCats)
              }
              disabled={boardLoading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-subtle px-3 py-2 text-sm text-text-muted transition-colors hover:border-accent/40 hover:text-accent disabled:opacity-40"
            >
              <RefreshCw
                size={12}
                className={boardLoading ? "animate-spin" : ""}
              />
              {boardLoading
                ? "Loading…"
                : practiceMode
                  ? "Generate next practice set"
                  : "Load another 10 random"}
            </button>
          )}
        </div>
      </Card>
    </section>
  );
}
