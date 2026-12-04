"use client";

import { ChevronDown } from "lucide-react";
import type { ModelGroupsResponse } from "@/lib/api";
import { DEEPSEEK_LABELS, GEMINI_LABELS } from "@/lib/constants";

export interface ModelSelectorProps {
  modelGroups: ModelGroupsResponse | null;
  value: string;
  onChange: (model: string) => void;
  className?: string;
  variant?: "pill" | "field";
  showProviderLabels?: boolean;
  ariaLabel?: string;
}

export function ModelSelector({
  modelGroups,
  value,
  onChange,
  className,
  variant = "field",
  showProviderLabels = false,
  ariaLabel = "Select AI model",
}: ModelSelectorProps) {
  if (!modelGroups) return null;

  const baseClass =
    variant === "pill"
      ? "appearance-none bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.08] text-text-primary text-xs font-medium rounded-full pl-3 pr-7 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#0A84FF]/50 cursor-pointer transition-all"
      : "w-full appearance-none bg-surface-2 border border-border-default rounded-xl px-3.5 py-2.5 pr-9 text-sm text-text-primary focus:outline-none focus:border-accent/50 cursor-pointer";

  return (
    <div className={`relative ${className ?? ""}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={baseClass}
      >
        {modelGroups.ollama.length > 0 && (
          <optgroup label="Ollama (Local)">
            {modelGroups.ollama.map((m) => (
              <option key={m} value={m} className="bg-surface-1">
                {m}
              </option>
            ))}
          </optgroup>
        )}
        {modelGroups.deepseek_configured && (
          <optgroup label="DeepSeek">
            {modelGroups.deepseek.map((m) => (
              <option key={m} value={m} className="bg-surface-1">
                {showProviderLabels ? DEEPSEEK_LABELS[m] ?? m : m}
              </option>
            ))}
          </optgroup>
        )}
        {modelGroups.gemini_configured && (
          <optgroup label="Gemini">
            {modelGroups.gemini.map((m) => (
              <option key={m} value={m} className="bg-surface-1">
                {showProviderLabels ? GEMINI_LABELS[m] ?? m : m}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <ChevronDown
        size={variant === "pill" ? 12 : 14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
      />
    </div>
  );
}
