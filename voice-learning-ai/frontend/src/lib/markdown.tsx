import React from "react";

/**
 * Lightweight markdown renderer for AI tutor chats, study guides, and mini-lessons.
 */
export function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) {
      parts.push(
        <code
          key={m.index}
          className="px-1.5 py-0.5 bg-white/[0.08] rounded-md text-[#34C759] text-xs font-mono"
        >
          {m[1]}
        </code>,
      );
    }
    if (m[2]) {
      parts.push(
        <strong key={m.index} className="text-white font-semibold">
          {m[2]}
        </strong>,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function renderMarkdown(text: string): React.ReactNode[] {
  return text.split("\n").map((line, i) => {
    const parts = renderInlineMarkdown(line);
    const isBullet = line.trimStart().startsWith("- ") || line.trimStart().startsWith("• ");
    if (isBullet) {
      return (
        <li key={i} className="ml-4 list-disc text-text-primary text-sm leading-relaxed">
          {parts.map((p) => (typeof p === "string" ? p.replace(/^[-•]\s*/, "") : p))}
        </li>
      );
    }
    return (
      <p
        key={i}
        className={`text-text-primary text-sm leading-relaxed ${line === "" ? "h-2" : ""}`}
      >
        {parts}
      </p>
    );
  });
}

export function renderMiniLesson(text: string): React.ReactNode[] {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## ")) {
      return (
        <h4 key={i} className="text-sm font-bold text-accent mt-3 mb-1">
          {line.slice(3)}
        </h4>
      );
    }
    if (line.startsWith("### ")) {
      return (
        <h5 key={i} className="text-xs font-bold text-text-primary mt-2 mb-0.5">
          {line.slice(4)}
        </h5>
      );
    }
    if (line.trimStart().startsWith("- ") || line.trimStart().startsWith("• ")) {
      return (
        <li key={i} className="ml-4 list-disc text-xs text-text-primary leading-relaxed">
          {renderInlineMarkdown(line.replace(/^\s*[-•]\s*/, ""))}
        </li>
      );
    }
    if (line.trim() === "") return <div key={i} className="h-1.5" />;
    return (
      <p key={i} className="text-xs text-text-primary leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    );
  });
}
