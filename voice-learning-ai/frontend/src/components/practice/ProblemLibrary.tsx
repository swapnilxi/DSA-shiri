"use client";

import { useState, type RefObject } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { Question } from "@/types/api";
import { DifficultyFilter } from "./DifficultyFilter";
import { ProblemSearch } from "./ProblemSearch";
import { ProblemRow } from "./ProblemRow";

export interface ProblemGroup {
  topic: string;
  total: number;
  items: Question[];
}

export interface ProblemLibraryProps {
  questionsTotal: number;
  filteredTotal: number;
  groups: ProblemGroup[];
  categories: { value: string; count: number }[];
  loading: boolean;
  loadFailed: boolean;
  hasMore: boolean;
  hasFilters: boolean;
  filterSummary: string;
  searchQuery: string;
  filterDifficulty: string;
  filterCategory: string;
  sentinelRef: RefObject<HTMLDivElement | null>;
  onSearchChange: (value: string) => void;
  onDifficultyChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onClearFilters: () => void;
  onRetryLoad: () => void;
}

export function ProblemLibrary({
  questionsTotal,
  filteredTotal,
  groups,
  categories,
  loading,
  loadFailed,
  hasMore,
  hasFilters,
  filterSummary,
  searchQuery,
  filterDifficulty,
  filterCategory,
  sentinelRef,
  onSearchChange,
  onDifficultyChange,
  onCategoryChange,
  onClearFilters,
  onRetryLoad,
}: ProblemLibraryProps) {
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const activeRefinements = Boolean(filterDifficulty || filterCategory);
  return (
    <section className="arena-library" id="library" aria-labelledby="arena-library-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="arena-library-title" className="text-xl font-semibold tracking-tight">Problem library</h2>
        <p role="status" className="text-sm tabular-nums text-text-muted">
          {loading
            ? "Loading"
            : loadFailed ? "Unavailable" : hasFilters
              ? `${filteredTotal} of ${questionsTotal}`
              : `${questionsTotal} problems`}
        </p>
      </div>

      <div className="arena-toolbar mt-4">
        <ProblemSearch value={searchQuery} onChange={onSearchChange} />
        <button
          type="button"
          className="arena-icon-button arena-filter-toggle"
          aria-label={activeRefinements ? "Filters applied" : "Filters"}
          aria-expanded={filtersExpanded}
          aria-controls="arena-library-filters"
          data-filtered={activeRefinements}
          onClick={() => setFiltersExpanded((expanded) => !expanded)}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
        </button>
        <div className="arena-library-options" data-expanded={filtersExpanded} id="arena-library-filters">
          <DifficultyFilter value={filterDifficulty} onChange={onDifficultyChange} />
          {categories.length > 0 && (
            <div className="relative min-w-0">
              <select
                value={filterCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="Filter by category"
                className={`min-h-11 w-full appearance-none rounded-xl border border-border-subtle bg-surface-2/60 pl-3.5 pr-9 text-base ${
                  filterCategory ? "text-text-primary" : "text-text-muted"
                }`}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.value} ({category.count})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
            </div>
          )}
        </div>
      </div>

      {hasFilters && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-text-muted">
          <span className="truncate">{filterSummary || "Filtered"}</span>
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-11 shrink-0 rounded-lg px-2.5 font-medium text-accent hover:bg-accent/10"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="mt-5" aria-busy={loading}>
        {loading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-[68px] animate-pulse rounded-xl bg-surface-1/60 ring-1 ring-border-subtle/60"
              />
            ))}
          </div>
        ) : loadFailed ? (
          <div className="rounded-2xl bg-surface-1/40 px-6 py-14 text-center ring-1 ring-border-subtle">
            <p className="text-[15px] font-medium">The problem bank didn&apos;t load</p>
            <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-text-muted">
              Try again to reload the problem library.
            </p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-5 rounded-lg bg-surface-2 px-3.5 py-1.5 text-[13px] font-medium text-text-primary ring-1 ring-border-default transition-colors hover:bg-surface-3"
            >
              Try again
            </button>
          </div>
        ) : filteredTotal === 0 ? (
          <div className="rounded-2xl bg-surface-1/40 px-6 py-16 text-center ring-1 ring-border-subtle">
            <p className="text-[15px] font-medium">No problems match these filters</p>
            <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-relaxed text-text-muted">
              Try a different difficulty, or clear the filters to see all {questionsTotal} problems.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 rounded-lg bg-surface-2 px-3.5 py-1.5 text-[13px] font-medium text-text-primary ring-1 ring-border-default transition-colors hover:bg-surface-3"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <section key={group.topic}>
                <div className="flex items-baseline justify-between px-1 pb-2">
                  <h3 className="text-[13px] font-semibold text-text-secondary">
                    {group.topic}
                  </h3>
                  <span className="text-[12px] tabular-nums text-text-muted">
                    {group.total}
                  </span>
                </div>
                <div className="overflow-hidden rounded-2xl bg-surface-1/50 ring-1 ring-border-subtle">
                  {group.items.map((question) => (
                    <ProblemRow
                      key={question.id}
                      question={question}
                    />
                  ))}
                </div>
              </section>
            ))}

            {hasMore && (
              <div
                ref={sentinelRef}
                className="flex items-center justify-center gap-2.5 py-4 text-[13px] text-text-muted"
              >
                <span className="size-1.5 animate-pulse rounded-full bg-text-muted" />
                Loading more problems
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
