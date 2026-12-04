"use client";

import { Check } from "lucide-react";
import type { TopicProgress } from "@/lib/api";

interface TopicProgressListProps {
  items: TopicProgress[];
  selected: string;
  onSelect: (topic: string) => void;
}

export function TopicProgressList({ items, selected, onSelect }: TopicProgressListProps) {
  return (
    <div className="arena-topic-list">
      {items.map((item) => {
        const complete = item.total > 0 && item.solved >= item.total;
        const started = item.solved > 0;
        const isSelected = selected === item.topic;

        return (
          <button
            key={item.topic}
            type="button"
            onClick={() => onSelect(isSelected ? "" : item.topic)}
            aria-pressed={isSelected}
            className="arena-topic-button"
          >
            <span className="flex items-baseline gap-2.5 sm:gap-3">
              <span
                className={`max-w-[12rem] truncate text-[13.5px] transition-colors sm:max-w-none sm:min-w-0 sm:flex-1 ${
                  isSelected ? "font-medium text-accent" : "text-text-primary"
                }`}
              >
                {item.topic}
              </span>
              {complete ? (
                <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium tabular-nums text-status-ok">
                  <Check size={12} aria-hidden="true" />
                  {item.total}
                </span>
              ) : (
                <span className="shrink-0 text-[12px] tabular-nums text-text-muted">
                  {item.solved}
                  <span className="text-text-muted/60"> / {item.total}</span>
                </span>
              )}
            </span>

            {/* Not-started topics show no meter, so an empty track can never be
                mistaken for a divider. Phones keep the strip compact. */}
            {started && (
              <span
                aria-hidden="true"
                className="mt-2 hidden h-[3px] w-full overflow-hidden rounded-full bg-surface-2 sm:block"
              >
                <span
                  className={`block h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    complete ? "bg-status-ok" : "bg-accent"
                  }`}
                  style={{ width: `${Math.round((item.solved / item.total) * 100)}%` }}
                />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
