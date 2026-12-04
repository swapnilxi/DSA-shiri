"use client";

export interface ScorePillProps {
  score: number | null | undefined;
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

export function ScorePill({
  score,
  size = "sm",
  showLabel = false,
  className,
}: ScorePillProps) {
  if (score == null) {
    return (
      <span
        className={[
          "inline-flex items-center rounded-md font-medium",
          size === "sm"
            ? "px-1.5 py-0.5 text-[11px]"
            : "px-2 py-0.5 text-xs",
          "text-text-muted bg-surface-2/60",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        —
      </span>
    );
  }

  const pct = Math.min(100, Math.max(0, score));
  const tier =
    pct >= 80
      ? {
          color: "text-status-ok",
          bg: "bg-status-ok/10",
          ring: "ring-1 ring-status-ok/30",
          label: "Strong",
        }
      : pct >= 60
        ? {
            color: "text-status-warn",
            bg: "bg-status-warn/10",
            ring: "ring-1 ring-status-warn/30",
            label: "Needs work",
          }
        : {
            color: "text-status-error",
            bg: "bg-status-error/10",
            ring: "ring-1 ring-status-error/30",
            label: "Not ready",
          };

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-md font-semibold",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        tier.bg,
        tier.color,
        tier.ring,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {pct.toFixed(0)}
      <span className="text-text-muted font-normal">/100</span>
      {showLabel ? (
        <span className="text-text-muted font-normal">· {tier.label}</span>
      ) : null}
    </span>
  );
}
