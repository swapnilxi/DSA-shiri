"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";

export function HintsContent({ content }: { content: unknown }) {
  const hints = content as string[];
  const [revealed, setRevealed] = useState(0);
  return (
    <div className="space-y-3">
      {hints.slice(0, revealed).map((h, i) => (
        <div
          key={i}
          className="flex gap-3.5 p-3.5 bg-white/[0.04] backdrop-blur border border-white/[0.08] rounded-2xl shadow-sm transition-all"
        >
          <span className="w-6 h-6 rounded-full bg-[#FF9500]/20 border border-[#FF9500]/30 text-[#FF9500] font-bold text-xs flex items-center justify-center shrink-0">
            {i + 1}
          </span>
          <p className="text-text-primary text-sm leading-relaxed pt-0.5">{h}</p>
        </div>
      ))}
      {revealed < hints.length && (
        <button
          onClick={() => setRevealed((r) => r + 1)}
          className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#FF9500]/40 text-[#FF9500] bg-[#FF9500]/10 hover:bg-[#FF9500]/15 active:scale-[0.99] text-xs font-semibold transition-all duration-150 flex items-center justify-center gap-2"
        >
          <Lightbulb size={14} />
          {revealed === 0
            ? "Reveal First Hint"
            : `Reveal Hint ${revealed + 1} of ${hints.length}`}
        </button>
      )}
      {revealed === hints.length && (
        <p className="text-center text-xs text-text-muted py-1 font-medium">
          All hints revealed · Try to synthesize the final code
        </p>
      )}
    </div>
  );
}
