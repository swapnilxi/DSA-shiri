"use client";

import React from "react";

export interface SectionProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Section({
  title,
  description,
  action,
  children,
  className,
}: SectionProps) {
  return (
    <div className={`flex flex-col gap-5 ${className ?? ""}`}>
      {(title || action) && (
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-text-primary tracking-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-text-muted mt-0.5">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className="rounded-xl border border-border-subtle bg-surface-1/40 p-5 sm:p-6">
        {children}
      </div>
    </div>
  );
}
