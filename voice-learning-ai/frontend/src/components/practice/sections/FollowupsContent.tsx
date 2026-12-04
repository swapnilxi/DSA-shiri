"use client";

export function FollowupsContent({ content }: { content: unknown }) {
  const questions = content as string[];
  return (
    <div className="space-y-2">
      {questions.map((q, i) => (
        <div
          key={i}
          className="flex gap-3 p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-2xl shadow-sm"
        >
          <span className="text-[#FFD60A] shrink-0 text-xs font-bold w-5 h-5 rounded-full bg-[#FFD60A]/15 flex items-center justify-center">
            {i + 1}
          </span>
          <p className="text-text-primary text-sm leading-relaxed">{q}</p>
        </div>
      ))}
    </div>
  );
}
