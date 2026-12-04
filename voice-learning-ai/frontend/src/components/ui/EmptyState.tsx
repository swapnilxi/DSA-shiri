"use client";

import React from "react";

export interface EmptyStateProps {
  icon?: "none" | "search" | "file" | "mic" | "book" | "database" | "settings";
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const emptyIcons: Record<string, React.ReactNode> = {
  search: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="2" strokeDasharray="2 4" />
      <line x1="26" y1="26" x2="34" y2="34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  file: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <path d="M14 6h12l4 4v20a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M14 10h12M14 16h12M14 22h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  mic: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <rect x="14" y="4" width="12" height="20" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M10 14v6a6 6 0 0 0 20 0v-6M14 34a4 4 0 0 1 8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  book: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <path d="M6 8h28v24a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 14h28M12 14v24M20 14v24M28 14v24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
    </svg>
  ),
  database: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <ellipse cx="20" cy="10" rx="12" ry="4" stroke="currentColor" strokeWidth="2" />
      <path d="M8 10v4c0 2.2 3.6 4 12 4s12-1.8 12-4v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 20v4c0 2.2 3.6 4 12 4s12-1.8 12-4v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 30v-4c0-2.2 3.6-4 12-4s12 1.8 12 4v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  settings: (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="text-text-muted/60 mx-auto mb-4">
      <circle cx="20" cy="20" r="14" stroke="currentColor" strokeWidth="2" />
      <path d="M20 10v4M20 26v4M10 20h4M26 20h4M13.5 13.5l2.8 2.8M23.7 23.7l2.8 2.8M13.5 26.5l2.8-2.8M23.7 16.3l2.8-2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
    </svg>
  ),
};

export function EmptyState({
  icon = "none",
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center gap-3 py-16 text-center",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon !== "none" && emptyIcons[icon] ? emptyIcons[icon] : null}
      <div className="text-center">
        <p className="text-base font-medium text-text-primary">{title}</p>
        {description && (
          <p className="mt-1 text-sm text-text-secondary leading-relaxed max-w-sm">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
