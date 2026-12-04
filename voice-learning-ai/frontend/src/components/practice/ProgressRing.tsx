"use client";

import type { ReactNode } from "react";

/** Ring geometry in viewBox units, so one element scales to any CSS size. */
const RADIUS = 47;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ProgressRingProps {
  /** Completion from 0 to 1. Values outside the range are clamped. */
  value: number;
  /** Accessible description, e.g. "Level 3, 45 percent to level 4". */
  label: string;
  children?: ReactNode;
  /** Size comes from CSS (`size-[92px] sm:size-[116px]`), not a prop. */
  className?: string;
}

/**
 * A progress ring drawn with a single SVG stroke.
 *
 * The stroke is driven by `stroke-dashoffset`, so changes animate continuously
 * instead of restarting, and `viewBox` scaling means one ring serves every
 * breakpoint.
 */
export function ProgressRing({ value, label, children, className }: ProgressRingProps) {
  const progress = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

  return (
    <div
      role="img"
      aria-label={label}
      className={`relative inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke="var(--border-default)"
          strokeWidth="6"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke="var(--iris)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
