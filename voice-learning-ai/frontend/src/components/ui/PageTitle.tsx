import type { ReactNode } from "react";

interface PageTitleProps {
  title: string;
  description?: string;
  /** Quiet figure on the same baseline as the title, e.g. "73 problems". */
  meta?: ReactNode;
}

/**
 * The opening of a page, matching DSA Arena: one large quiet title, a single
 * line of description, and any count pushed to the far edge as muted figures.
 * Pages that need real weight (XP, level) use a panel instead of this.
 */
export function PageTitle({ title, description, meta }: PageTitleProps) {
  return (
    <header>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="text-[2.125rem] font-semibold leading-[1.08] tracking-[-0.024em] sm:text-[2.75rem]">
          {title}
        </h1>
        {meta && <p className="text-[12px] tabular-nums text-text-muted">{meta}</p>}
      </div>
      {description && (
        <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-text-secondary">
          {description}
        </p>
      )}
    </header>
  );
}
