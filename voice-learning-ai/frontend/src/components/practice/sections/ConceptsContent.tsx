"use client";

export function ConceptsContent({ content }: { content: unknown }) {
  const concepts = content as string[];
  return (
    <div className="flex flex-wrap gap-2">
      {concepts.map((c, i) => (
        <span
          key={i}
          className="px-3 py-1.5 bg-[#0A84FF]/12 border border-[#0A84FF]/25 text-[#0A84FF] rounded-full text-xs font-medium tracking-tight shadow-sm"
        >
          {c}
        </span>
      ))}
    </div>
  );
}
