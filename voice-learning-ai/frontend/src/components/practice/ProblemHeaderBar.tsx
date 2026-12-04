"use client";

import Link from "next/link";
import { ChevronLeft, List } from "lucide-react";
import { ModelSelector } from "@/components/ui/ModelSelector";
import type { ModelGroupsResponse } from "@/lib/api";
import type { Question } from "@/types/api";

export interface ProblemHeaderBarProps {
  question: Question;
  model: string;
  modelGroups: ModelGroupsResponse | null;
  onModelChange: (model: string) => void;
  onOpenDrawer: () => void;
}

export function ProblemHeaderBar({
  question,
  model,
  modelGroups,
  onModelChange,
  onOpenDrawer,
}: ProblemHeaderBarProps) {
  return (
    <header className="arena-workspace-header">
      <div className="arena-workspace-toolbar mx-auto max-w-7xl">
        <Link href="/practice" aria-label="Back to DSA Arena" className="arena-icon-button text-accent">
          <ChevronLeft size={22} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{question.topic || "Practice"}</p>
          {question.category && question.category !== question.topic && (
            <p className="truncate text-sm text-text-muted">{question.category}</p>
          )}
        </div>
        <ModelSelector
          modelGroups={modelGroups}
          value={model}
          onChange={onModelChange}
          ariaLabel="Coaching model"
          className="arena-model-picker"
        />
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            onOpenDrawer();
          }}
          className="arena-action arena-library-button"
          aria-label="Open question library"
          aria-haspopup="dialog"
        >
          <List size={18} aria-hidden="true" />
          <span>Problems</span>
        </button>
      </div>
    </header>
  );
}
