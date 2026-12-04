"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, MessageCircle, SendHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { renderMarkdown } from "@/lib/markdown";
import { QUICK_PROMPTS } from "./sections/sectionConfig";
import type { ChatMsg } from "./sections/types";

export interface NovaTutorSidebarProps {
  questionId: number;
  model: string;
}

export function NovaTutorSidebar({ questionId, model }: NovaTutorSidebarProps) {
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [quickPromptsOpen, setQuickPromptsOpen] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatHistory.length) chatEndRef.current?.scrollIntoView({ block: "nearest" });
  }, [chatHistory]);

  const sendChat = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || chatLoading) return;
      setChatInput("");
      const newHistory: ChatMsg[] = [...chatHistory, { role: "user", content: msg }];
      setChatHistory(newHistory);
      setChatLoading(true);
      try {
        const res = await api.practiceChat(
          questionId,
          msg,
          newHistory.map((m) => ({ role: m.role, content: m.content })),
          model || undefined,
        );
        setChatHistory((prev) => [...prev, { role: "assistant", content: res.reply }]);
      } catch (e: unknown) {
        const errMsg = e instanceof Error ? e.message : "Chat failed";
        setChatHistory((prev) => [
          ...prev,
          { role: "assistant", content: `⚠️ ${errMsg}` },
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [chatHistory, chatLoading, model, questionId],
  );

  return (
    <aside id="practice-coach" className="arena-coach" aria-labelledby="practice-coach-title">
      <header className="flex shrink-0 items-center gap-3 border-b border-border-subtle p-4">
        <span className="arena-hero-icon"><MessageCircle size={18} aria-hidden="true" /></span>
        <h2 id="practice-coach-title" className="font-semibold">Nova coach</h2>
      </header>
      <div role="log" aria-label="Coaching conversation" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {chatHistory.length === 0 && (
          <p className="rounded-xl bg-surface-2/70 p-3 text-sm text-text-secondary">
            Ask about your approach, its complexity, or an edge case.
          </p>
        )}

        {chatHistory.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[90%] min-w-0 break-words p-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-accent text-surface-1 rounded-[18px] rounded-br-[3px] shadow-sm"
                  : "bg-surface-2/90 border border-white/[0.08] text-text-primary rounded-[18px] rounded-bl-[3px] shadow-sm"
              }`}
            >
              {msg.role === "assistant" ? renderMarkdown(msg.content) : msg.content}
            </div>
          </div>
        ))}
        {chatLoading && (
          <div className="flex justify-start">
            <div className="bg-surface-2 border border-white/[0.08] rounded-[18px] rounded-bl-[3px] px-3.5 py-2.5">
              <span className="flex gap-1.5">
                <span
                  className="w-1.5 h-1.5 bg-[#0A84FF] rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-[#0A84FF] rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-[#0A84FF] rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="shrink-0 border-t border-border-subtle bg-surface-1">
        <div className="border-b border-border-subtle">
          <button
            onClick={() => setQuickPromptsOpen((o) => !o)}
            aria-expanded={quickPromptsOpen}
            className="flex min-h-11 w-full items-center justify-between px-4 text-sm font-semibold text-text-secondary hover:text-text-primary"
          >
            <span>Suggested Prompts</span>
            <ChevronDown
              size={12}
              className={`transition-transform duration-200 ${quickPromptsOpen ? "rotate-180" : ""}`}
            />
          </button>
          {quickPromptsOpen && (
            <div className="px-3 pb-2.5 space-y-1">
              {QUICK_PROMPTS.slice(0, 3).map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => sendChat(prompt)}
                  className="min-h-11 w-full rounded-lg bg-surface-2 px-3 py-2 text-left text-sm text-text-secondary hover:bg-surface-3"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-3">
          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-2 p-1">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  sendChat(chatInput);
                }
              }}
              placeholder="Ask Nova…"
              aria-label="Message Nova"
              className="min-w-0 flex-1 rounded-lg bg-transparent px-2.5 py-2 text-text-primary placeholder:text-text-muted"
            />
            <button
              onClick={() => sendChat(chatInput)}
              disabled={!chatInput.trim() || chatLoading}
              className="arena-icon-button arena-action-primary"
              aria-label="Send message"
            >
              <SendHorizontal size={13} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
