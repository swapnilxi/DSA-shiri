"use client";

import React from "react";

export interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  action,
  children,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className ?? ""}`}
    >
      <div>
        <h1 className="app-page-title">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-prose text-base leading-relaxed text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && <div className="sm:ml-4">{action}</div>}
      {children}
    </div>
  );
}
