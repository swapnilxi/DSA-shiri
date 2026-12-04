"use client";

export function ApproachContent({ content }: { content: unknown }) {
  const data = content as { steps: string[]; tips: string[] };
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2.5">
          Algorithmic Step-by-Step
        </p>
        <ol className="space-y-2.5">
          {data.steps.map((s, i) => (
            <li
              key={i}
              className="flex gap-3 bg-white/[0.03] border border-white/[0.06] p-3 rounded-2xl"
            >
              <span className="shrink-0 w-6 h-6 rounded-full bg-[#0A84FF]/20 border border-[#0A84FF]/35 text-[#0A84FF] text-xs flex items-center justify-center font-bold">
                {i + 1}
              </span>
              <p className="text-text-primary text-sm leading-relaxed">{s}</p>
            </li>
          ))}
        </ol>
      </div>
      {data.tips?.length > 0 && (
        <div className="pt-2">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-2">
            Interviewer Signals
          </p>
          <ul className="space-y-1.5">
            {data.tips.map((t, i) => (
              <li key={i} className="flex gap-2 text-xs sm:text-sm text-text-secondary">
                <span className="text-[#34C759] shrink-0 font-bold">→</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
