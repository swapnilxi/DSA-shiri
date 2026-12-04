import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Question } from "@/types/api";

const difficultyColors: Record<string, string> = {
  Easy: "bg-status-ok/10 text-status-ok",
  Medium: "bg-status-warn/10 text-status-warn",
  Hard: "bg-status-error/10 text-status-error",
};

export interface ProblemRowProps {
  question: Question;
}

export function ProblemRow({ question }: ProblemRowProps) {
  const company = question.company !== "General" ? question.company : null;

  return (
    <Link href={`/practice/${question.id}`} className="arena-problem-row">
      <span className="min-w-0">
        <span className="line-clamp-2 text-base font-medium leading-snug text-text-primary">{question.question}</span>
        {(question.category || company) && (
          <span className="mt-1 block truncate text-sm text-text-muted">
            {[question.category, company].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
      <span className={`arena-difficulty-badge ${difficultyColors[question.difficulty] ?? "bg-surface-2 text-text-secondary"}`}>
        {question.difficulty}
      </span>
      <ChevronRight size={16} className="text-text-muted" aria-hidden="true" />
    </Link>
  );
}
