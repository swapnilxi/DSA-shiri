"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { SessionAnalysis } from "@/types/api";

export function ReadinessBadge({
  value,
  size = "sm",
}: {
  value: SessionAnalysis["readiness"];
  size?: "sm" | "md";
}) {
  const iconSize = size === "md" ? 14 : 12;
  const cfg = {
    Strong: {
      cls: "bg-status-ok/10 text-status-ok border-status-ok/35",
      icon: <CheckCircle2 size={iconSize} />,
    },
    "Needs Work": {
      cls: "bg-status-warn/10 text-status-warn border-status-warn/35",
      icon: <AlertTriangle size={iconSize} />,
    },
    "Not Ready": {
      cls: "bg-status-error/12 text-status-error border-status-error/35",
      icon: <XCircle size={iconSize} />,
    },
  }[value];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${
        size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      } ${cfg.cls}`}
    >
      {cfg.icon} {value}
    </span>
  );
}
