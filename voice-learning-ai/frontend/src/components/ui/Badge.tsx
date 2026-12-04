"use client";

import React from "react";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "gold"
  | "ok"
  | "warn"
  | "error"
  | "muted";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
}

const variantMap: Record<
  BadgeVariant,
  { bg: string; text: string; ring?: string }
> = {
  neutral: { bg: "bg-surface-2", text: "text-text-secondary" },
  accent: { bg: "bg-accent/10", text: "text-accent", ring: "ring-1 ring-accent/25" },
  gold: { bg: "bg-gold/10", text: "text-gold", ring: "ring-1 ring-gold/30" },
  ok: { bg: "bg-status-ok/10", text: "text-status-ok", ring: "ring-1 ring-status-ok/30" },
  warn: { bg: "bg-status-warn/10", text: "text-status-warn", ring: "ring-1 ring-status-warn/30" },
  error: { bg: "bg-status-error/10", text: "text-status-error", ring: "ring-1 ring-status-error/30" },
  muted: { bg: "bg-surface-2/60", text: "text-text-muted" },
};

const dotColorMap: Record<BadgeVariant, string> = {
  ok: "bg-status-ok",
  warn: "bg-status-warn",
  error: "bg-status-error",
  accent: "bg-accent",
  gold: "bg-gold",
  neutral: "bg-text-muted",
  muted: "bg-text-muted",
};

export function Badge({
  children,
  variant = "neutral",
  size = "sm",
  dot = false,
  className,
}: BadgeProps) {
  const v = variantMap[variant];
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full font-medium",
        size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs",
        v.bg,
        v.text,
        v.ring ?? "",
        dot && "gap-1.5",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dot && <span className={`size-1.5 rounded-full ${dotColorMap[variant]}`} />}
      {children}
    </span>
  );
}
