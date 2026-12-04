"use client";

import { ChevronRight, Zap } from "lucide-react";
import { Badge, Card, EmptyState, ScorePill, Section } from "@/components/ui/Shell";
import { formatDate } from "@/lib/constants";
import type { Session } from "@/types/api";

export interface RecentSessionsPanelProps {
  sessions: Session[];
  onViewAll: () => void;
  onOpenSession: (sessionId: number) => void;
  onStartFirst: () => void;
}

export function RecentSessionsPanel({
  sessions,
  onViewAll,
  onOpenSession,
  onStartFirst,
}: RecentSessionsPanelProps) {
  return (
    <Section
      title="Recent sessions"
      description={`${sessions.length} total session${sessions.length !== 1 ? "s" : ""}`}
      action={
        sessions.length > 0 ? (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:text-accent-bright"
          >
            View all
            <ChevronRight size={12} />
          </button>
        ) : null
      }
    >
      {sessions.length === 0 ? (
        <EmptyState
          icon="mic"
          title="No sessions yet"
          description="Your completed interviews will appear here."
          action={
            <button
              type="button"
              onClick={onStartFirst}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-surface-0 shadow-sm shadow-accent/20 transition-all hover:bg-accent-bright"
            >
              Start your first interview
              <Zap size={12} className="text-gold" />
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-2">
          {sessions.slice(0, 5).map((s) => (
            <Card
              key={s.id}
              hover
              className="cursor-pointer"
              onClick={() => onOpenSession(s.id)}
            >
              <div className="flex items-center gap-3">
                <ScorePill score={s.total_score} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {s.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-text-muted">{formatDate(s.started_at)}</span>
                    {s.topic && s.topic !== "random" && (
                      <Badge variant="accent" size="sm">
                        {s.topic}
                      </Badge>
                    )}
                    <Badge
                      variant={
                        s.status === "completed"
                          ? "ok"
                          : s.status === "active"
                            ? "accent"
                            : "muted"
                      }
                      size="sm"
                    >
                      {s.status}
                    </Badge>
                    {s.follow_up_mode && (
                      <Badge variant="ok" dot size="sm">
                        follow-up
                      </Badge>
                    )}
                  </div>
                </div>
                <ChevronRight
                  size={13}
                  className="shrink-0 text-text-muted group-hover:text-accent transition-colors"
                />
              </div>
            </Card>
          ))}

          {sessions.length > 5 && (
            <button
              type="button"
              onClick={onViewAll}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-subtle px-3 py-2 text-xs text-text-muted transition-colors hover:border-accent/40 hover:text-accent w-full"
            >
              +{sessions.length - 5} more sessions
              <ChevronRight size={11} />
            </button>
          )}
        </div>
      )}
    </Section>
  );
}
