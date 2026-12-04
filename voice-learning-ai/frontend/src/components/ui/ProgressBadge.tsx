"use client";

export interface ProgressBadgeProps {
  value: number;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

export function ProgressBadge({
  value,
  label,
  size = "sm",
  className,
}: ProgressBadgeProps) {
  const pct = Math.min(100, Math.max(0, value));
  const color =
    pct >= 80
      ? "bg-status-ok"
      : pct >= 60
        ? "bg-status-warn"
        : "bg-status-error";

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full font-medium",
        size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs",
        `${color}/10`,
        color === "bg-status-ok"
          ? "text-status-ok ring-1 ring-status-ok/25"
          : color === "bg-status-warn"
            ? "text-status-warn ring-1 ring-status-warn/25"
            : "text-status-error ring-1 ring-status-error/25",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {label && <span>{label}</span>}
      <span className="text-text-muted font-normal">{pct.toFixed(0)}</span>
    </span>
  );
}
