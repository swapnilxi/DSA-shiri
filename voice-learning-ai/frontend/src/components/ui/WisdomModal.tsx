"use client";

import { useState, useEffect } from "react";
import { Sparkles, X, RefreshCw } from "lucide-react";
import { AppDialog } from "./AppDialog";

interface WisdomQuote {
  quote: string;
  source: string;
  theme: "Wisdom" | "Courage" | "Focus" | "Mastery";
  action: string;
}

const WISDOM_COLLECTION: WisdomQuote[] = [
  {
    theme: "Courage",
    quote: "You have power over your mind — not outside events. Realize this, and you will find strength.",
    source: "Marcus Aurelius, Meditations",
    action: "Face challenging algorithms without anxiety. One edge case at a time.",
  },
  {
    theme: "Wisdom",
    quote: "We do not rise to the level of our expectations; we fall to the level of our training.",
    source: "Archilochus",
    action: "Focus on articulating your thought process cleanly rather than rushing to perfection.",
  },
  {
    theme: "Mastery",
    quote: "First solve the problem. Then, write the code.",
    source: "John Johnson",
    action: "State the brute force, analyze bottlenecks, and clarify constraints before coding.",
  },
  {
    theme: "Focus",
    quote: "The impediment to action advances action. What stands in the way becomes the way.",
    source: "Marcus Aurelius",
    action: "When an interviewer pushes back with follow-ups, treat it as a partnership.",
  },
  {
    theme: "Courage",
    quote: "Do not fear failure so much as fear taking no action. Growth lives on the edge of uncertainty.",
    source: "Zen Proverb",
    action: "Embrace challenging Hard topics today. Every attempt strengthens pattern intuition.",
  },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function WisdomModal({ isOpen, onClose }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setIndex(Math.floor(Math.random() * WISDOM_COLLECTION.length));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const current = WISDOM_COLLECTION[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % WISDOM_COLLECTION.length);
  };

  const themeColors: Record<WisdomQuote["theme"], { bg: string; text: string }> = {
    Wisdom:   { bg: "bg-accent/10", text: "text-accent" },
    Courage:  { bg: "bg-gold/10", text: "text-gold" },
    Focus:    { bg: "bg-status-warn/10", text: "text-status-warn" },
    Mastery:  { bg: "bg-status-ok/10", text: "text-status-ok" },
  };

  const theme = themeColors[current.theme];

  return (
    <AppDialog titleId="reflection-title" onClose={onClose}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="reflection-title" className="text-xl font-semibold">Reflection</h2>
        <button type="button" onClick={onClose} className="app-reflection-button" aria-label="Close reflection">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="my-4 flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${theme.bg} ${theme.text}`}>{current.theme}</span>
        <span className="text-sm tabular-nums text-text-muted">{index + 1} of {WISDOM_COLLECTION.length}</span>
      </div>
      <blockquote className="rounded-xl bg-surface-2/65 p-4">
        <p className="text-base font-medium italic leading-relaxed">“{current.quote}”</p>
        <cite className="mt-2 block text-sm not-italic text-text-secondary">{current.source}</cite>
      </blockquote>
      <p className="my-4 flex items-start gap-2 text-sm text-text-secondary">
        <Sparkles size={16} aria-hidden="true" className="mt-1 shrink-0 text-accent" />
        {current.action}
      </p>
      <button type="button" onClick={handleNext} className="app-primary-action">
        <RefreshCw size={16} aria-hidden="true" /> Next reflection
      </button>
    </AppDialog>
  );
}
