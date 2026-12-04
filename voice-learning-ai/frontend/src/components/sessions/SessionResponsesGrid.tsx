"use client";

import { BookOpen, ExternalLink } from "lucide-react";
import { scoreColor } from "@/lib/constants";
import type { SessionResponse } from "@/types/api";

export interface SessionResponsesGridProps {
  loading: boolean;
  responses: SessionResponse[];
}

export function SessionResponsesGrid({
  loading,
  responses,
}: SessionResponsesGridProps) {
  return (
    <div className="border-t border-border-subtle/60 bg-surface-0/60 px-4 py-3">
      {loading && (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 rounded-xl bg-surface-2 animate-pulse" />
          ))}
        </div>
      )}
      {!loading && responses.length === 0 && (
        <p className="text-xs text-text-muted py-3 text-center">
          No responses recorded for this session.
        </p>
      )}
      {!loading && responses.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-text-muted mb-2 flex items-center gap-1.5">
            <BookOpen size={11} /> Questions answered — click to practice
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {responses.map((resp, i) => {
              const diffCls =
                resp.difficulty === "Hard"
                  ? "bg-status-error/12 text-status-error border-status-error/30"
                  : resp.difficulty === "Medium"
                    ? "bg-status-warn/10 text-status-warn border-status-warn/30"
                    : "bg-status-ok/10 text-status-ok border-status-ok/30";
              return (
                <button
                  key={resp.id}
                  onClick={() => window.open(`/practice/${resp.question_id}`, "_blank")}
                  className="text-left group flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-2/60 border border-border-default/60 hover:border-accent/35 hover:bg-accent/10 transition-all"
                >
                  <span className="text-xs text-text-muted font-mono shrink-0 mt-0.5 w-4">
                    {i + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span
                        className={`text-[10px] font-medium border rounded px-1 py-0.5 ${diffCls}`}
                      >
                        {resp.difficulty}
                      </span>
                      <span className="text-[10px] text-accent bg-accent/30 border border-accent/25 rounded px-1 py-0.5 truncate max-w-[120px]">
                        {resp.topic}
                      </span>
                      <span
                        className={`text-[10px] font-bold ml-auto ${scoreColor(resp.total)}`}
                      >
                        {resp.total}/100
                      </span>
                    </div>
                    <p className="text-xs text-text-primary line-clamp-2 leading-snug">
                      {resp.question}
                    </p>
                    <p className="text-[10px] text-text-muted group-hover:text-accent mt-1 transition-colors flex items-center gap-1">
                      <ExternalLink size={9} /> Open in practice mode
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
