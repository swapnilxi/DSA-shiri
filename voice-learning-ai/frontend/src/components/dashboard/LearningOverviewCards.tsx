"use client";

import { Badge, Card } from "@/components/ui/Shell";
import { xpProgress } from "@/lib/constants";
import type { LearningProfileState } from "@/types/api";

export function LearningOverviewCards({
  learningState,
}: {
  learningState: LearningProfileState;
}) {
  const progress = xpProgress(learningState.total_xp);

  return (
    <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="col-span-1 sm:col-span-2 lg:col-span-2" hover>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:items-start">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 ring-1 ring-accent/20">
              <span className="text-xl font-bold text-accent">
                L{learningState.level}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-text-primary">
                  Level {learningState.level}
                </span>
                <Badge variant="gold" size="sm">
                  {learningState.total_xp} XP
                </Badge>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                {learningState.solved_count} problems solved
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:justify-end">
            <div className="w-32">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-text-muted">Progress to next level</span>
                <span className="text-text-muted font-medium">
                  {progress.remaining} XP remaining
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accent to-gold"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card hover>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 ring-1 ring-gold/25">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-gold"
            >
              <path
                d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 6v4M12 14v2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <div className="text-xl font-bold text-gold tracking-tight">
              {learningState.streak_days}
            </div>
            <div className="text-xs text-text-muted">day streak</div>
          </div>
        </div>
      </Card>

      <Card hover={false} className="border-accent/15 bg-accent/[0.02]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-accent"
            >
              <path
                d="M12 4l4 8h8v2h-8l4 8-4 8H8l-4-8h-8V12h8L12 4z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">
            {learningState.nova_message}
          </p>
        </div>
      </Card>
    </div>
  );
}
