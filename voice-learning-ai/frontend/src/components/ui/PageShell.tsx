"use client";

import React from "react";

export interface PageShellProps {
  children: React.ReactNode;
  className?: string;
}

export function PageShell({ children, className }: PageShellProps) {
  return (
    <div className={`app-page app-content mx-auto max-w-6xl ${className ?? ""}`}>
      {children}
    </div>
  );
}
