"use client";

import { renderMarkdown } from "@/lib/markdown";

export function SampleAnswerContent({ content }: { content: unknown }) {
  const data = content as { answer: string; key_points: string[] };
  return (
    <div className="space-y-4">
      <div className="bg-white/[0.03] border border-white/[0.07] p-4 rounded-2xl">
        <div className="space-y-1">{renderMarkdown(data.answer)}</div>
      </div>
      {data.key_points?.length > 0 && (
        <div className="p-4 bg-[#34C759]/10 border border-[#34C759]/25 rounded-2xl">
          <p className="text-xs font-semibold text-[#34C759] uppercase tracking-wider mb-2">
            Key Takeaways
          </p>
          <ul className="space-y-1.5">
            {data.key_points.map((kp, i) => (
              <li key={i} className="flex gap-2 text-xs sm:text-sm text-text-primary">
                <span className="text-[#34C759] shrink-0">✓</span>
                {kp}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
