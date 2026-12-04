/**
 * Shared constants, model labels, formatting helpers, and score/difficulty tokens.
 */

export const DEEPSEEK_LABELS: Record<string, string> = {
  "deepseek-chat": "DeepSeek V3 (Chat)",
  "deepseek-reasoner": "DeepSeek R1 (Reasoner)",
};

export const GEMINI_LABELS: Record<string, string> = {
  "gemini-2.5-flash": "Gemini 2.5 Flash (free tier)",
  "gemini-flash-lite-latest": "Gemini 2.5 Flash-Lite (free tier, fastest)",
};

export const XP_PER_LEVEL = 250;

export function xpProgress(totalXp: number) {
  const remainder = totalXp % XP_PER_LEVEL;
  const pct = (remainder / XP_PER_LEVEL) * 100;
  const remaining = XP_PER_LEVEL - remainder;
  return { pct, remaining, level: Math.floor(totalXp / XP_PER_LEVEL) + 1 };
}

export function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatElapsedTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export const DIFFICULTY_BADGE_COLORS: Record<
  string,
  { badge: string; text: string; bg: string; border: string }
> = {
  Easy: {
    badge: "text-[#34C759] bg-[#34C759]/15 border-[#34C759]/30",
    text: "text-[#34C759]",
    bg: "bg-[#34C759]/15",
    border: "border-[#34C759]/30",
  },
  Medium: {
    badge: "text-[#FF9500] bg-[#FF9500]/15 border-[#FF9500]/30",
    text: "text-[#FF9500]",
    bg: "bg-[#FF9500]/15",
    border: "border-[#FF9500]/30",
  },
  Hard: {
    badge: "text-[#FF3B30] bg-[#FF3B30]/15 border-[#FF3B30]/30",
    text: "text-[#FF3B30]",
    bg: "bg-[#FF3B30]/15",
    border: "border-[#FF3B30]/30",
  },
};

export function scoreColor(score?: number | null) {
  if (score == null) return "text-text-muted";
  if (score >= 80) return "text-status-ok";
  if (score >= 60) return "text-status-warn";
  return "text-status-error";
}

export function scoreBg(score?: number | null) {
  if (score == null) return "border-border-default bg-surface-2/60";
  if (score >= 80) return "border-status-ok/30 bg-status-ok/10";
  if (score >= 60) return "border-status-warn/30 bg-status-warn/10";
  return "border-status-error/30 bg-status-error/10";
}
