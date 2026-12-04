import { Lightbulb } from "lucide-react";
import type { Question } from "@/types/api";

const difficultyColors: Record<string, string> = {
  Easy: "bg-status-ok/10 text-status-ok",
  Medium: "bg-status-warn/10 text-status-warn",
  Hard: "bg-status-error/10 text-status-error",
};

export function ProblemStatementCard({ question }: { question: Question }) {
  return (
    <section className="arena-surface arena-statement" aria-labelledby="practice-question">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-sm font-semibold text-accent">Problem</span>
        <span className={`arena-difficulty-badge ${difficultyColors[question.difficulty] ?? "bg-surface-2 text-text-secondary"}`}>
          {question.difficulty}
        </span>
        {question.company && <span className="text-sm text-text-muted">{question.company}</span>}
      </div>
      <h1 id="practice-question" className="text-lg font-semibold leading-relaxed tracking-tight sm:text-xl">
        {question.question}
      </h1>
      {question.source_file === "careerverse_practice.csv" && question.expected_keywords && (
        <details className="mt-4 rounded-xl bg-surface-2/70 px-3">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg text-sm font-semibold text-accent">
            <Lightbulb size={16} aria-hidden="true" />
            Reference guidance
          </summary>
          <p className="pb-3 text-sm text-text-secondary">{question.expected_keywords}</p>
        </details>
      )}
    </section>
  );
}
