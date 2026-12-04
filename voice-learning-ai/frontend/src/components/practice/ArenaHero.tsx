"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, CheckCircle2, Flame, RotateCcw } from "lucide-react";
import type { LearningProfileState } from "@/lib/api";
import { ProgressRing } from "./ProgressRing";

const XP_PER_LEVEL = 250;

interface ArenaHeroProps {
  state: LearningProfileState | null;
}

export function ArenaHero({ state }: ArenaHeroProps) {
  const xp = state?.total_xp ?? 0;
  const level = state?.level ?? 1;
  const progress = (xp % XP_PER_LEVEL) / XP_PER_LEVEL;
  const daily = state?.daily_quest;
  const review = state?.due_revisions[0];
  const dailyPath = daily && `/practice/${daily.id}`;

  return (
    <header className="arena-hero">
      <div className="arena-hero-title">
        <h1>DSA Arena</h1>
      </div>

      <div className="arena-overview">
        <section className="arena-today" aria-labelledby="arena-today-title">
          <span className="arena-hero-icon"><CalendarDays size={21} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="arena-today-title" className="text-sm font-semibold text-accent">{daily ? "Today’s problem" : "Start practicing"}</h2>
            {daily && (
              <>
                <p className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-text-primary sm:text-lg">{daily.question}</p>
                <p className="mt-1.5 text-sm text-text-secondary">{[daily.topic, daily.difficulty].filter(Boolean).join(" · ")}</p>
              </>
            )}
          </div>
          <Link
            href={dailyPath || "#library"}
            className="arena-action arena-action-primary"
          >
            {daily ? "Open problem" : "Browse library"}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </section>

        <section className="arena-progress" aria-label="Practice progress">
          {state && (
            <ProgressRing
              value={progress}
              label={`Level ${level}, ${Math.round(progress * 100)} percent to level ${level + 1}`}
              className="arena-level-ring"
            >
              <span className="text-lg font-semibold leading-none tabular-nums">{level}</span>
              <span className="mt-0.5 text-[.6875rem] font-medium text-text-secondary">Level</span>
            </ProgressRing>
          )}
          <dl className="arena-progress-stats">
            <div className="arena-progress-stat">
              <dt><CheckCircle2 size={14} aria-hidden="true" className="text-status-ok" /> Solved</dt>
              <dd>{state?.solved_count ?? "—"}</dd>
            </div>
            <div className="arena-progress-stat">
              <dt><Flame size={14} aria-hidden="true" className="text-status-warn" /> Streak</dt>
              <dd>{state ? `${state.streak_days}d` : "—"}</dd>
            </div>
          </dl>
          {review ? (
            <Link href={`/practice/${review.question_id}`} className="arena-review-link">
              <RotateCcw size={14} aria-hidden="true" /> Review due ({state?.due_revisions.length})
            </Link>
          ) : state && (
            <p className="arena-progress-xp">{xp} XP · {XP_PER_LEVEL - (xp % XP_PER_LEVEL)} to next level</p>
          )}
        </section>
      </div>
    </header>
  );
}
