"use client";

import { useState } from "react";
import { ChevronDown, Lightbulb, Map, Sparkles } from "lucide-react";
import type { DeepDiveData } from "./types";

export function DeepDiveContent({ content }: { content: unknown }) {
  const d = content as DeepDiveData;
  const [openConcept, setOpenConcept] = useState<number | null>(null);
  const [openScenario, setOpenScenario] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      <div className="p-4 bg-gradient-to-r from-[#0A84FF]/15 via-[#5E5CE6]/15 to-transparent border border-[#0A84FF]/25 rounded-2xl">
        <p className="text-[11px] font-bold text-[#0A84FF] uppercase tracking-wider mb-1">
          Architecture Summary
        </p>
        <p className="text-sm text-text-primary leading-relaxed font-medium">{d.tldr}</p>
      </div>

      {d.real_world_scenarios?.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider px-1">
            Production Scenarios
          </p>
          {d.real_world_scenarios.map((s, i) => (
            <div
              key={i}
              className="border border-white/[0.08] bg-white/[0.03] rounded-2xl overflow-hidden"
            >
              <button
                onClick={() => setOpenScenario(openScenario === i ? null : i)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/[0.04] active:scale-[0.99] transition-all text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-[#FFD60A]/15 text-[#FFD60A] text-xs font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-sm font-semibold text-text-primary truncate">
                    {s.title}
                  </span>
                </div>
                <ChevronDown
                  size={14}
                  className={`text-text-muted transition-transform duration-200 ${openScenario === i ? "rotate-180" : ""}`}
                />
              </button>
              {openScenario === i && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/[0.06]">
                  <p className="text-xs text-text-secondary leading-relaxed">{s.context}</p>
                  <div className="bg-[#34C759]/10 border border-[#34C759]/20 rounded-xl p-3">
                    <p className="text-xs font-semibold text-[#34C759] mb-1">How it applies</p>
                    <p className="text-xs text-text-primary leading-relaxed">
                      {s.how_it_applies}
                    </p>
                  </div>
                  <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/20 rounded-xl p-3">
                    <p className="text-xs font-semibold text-[#FF3B30] mb-1">
                      Failure mode without it
                    </p>
                    <p className="text-xs text-text-primary leading-relaxed">
                      {s.what_breaks_without_it}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {d.core_concepts?.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider px-1">
            Core Concepts in Depth
          </p>
          {d.core_concepts.map((c, i) => (
            <div
              key={i}
              className="border border-white/[0.08] bg-white/[0.03] rounded-2xl overflow-hidden"
            >
              <button
                onClick={() => setOpenConcept(openConcept === i ? null : i)}
                className="w-full flex items-start justify-between px-4 py-3 hover:bg-white/[0.04] active:scale-[0.99] transition-all text-left"
              >
                <div>
                  <p className="text-sm font-semibold text-text-primary">{c.name}</p>
                  <p className="text-xs text-text-muted mt-0.5">{c.one_liner}</p>
                </div>
                <ChevronDown
                  size={14}
                  className={`text-text-muted shrink-0 ml-3 mt-1 transition-transform duration-200 ${openConcept === i ? "rotate-180" : ""}`}
                />
              </button>
              {openConcept === i && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/[0.06]">
                  <p className="text-sm text-text-primary leading-relaxed">
                    {c.deep_explanation}
                  </p>
                  <div className="flex gap-2.5 bg-[#FFD60A]/10 border border-[#FFD60A]/20 rounded-xl p-3">
                    <Lightbulb size={16} className="text-[#FFD60A] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#FFD60A] mb-0.5">
                        Intuitive Analogy
                      </p>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {c.analogy}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {d.mental_model && (
        <div className="p-4 bg-[#FF9500]/10 border border-[#FF9500]/25 rounded-2xl flex gap-3">
          <Map size={18} className="text-[#FF9500] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-[#FF9500] mb-1">Mental Model</p>
            <p className="text-xs text-text-primary leading-relaxed">{d.mental_model}</p>
          </div>
        </div>
      )}

      {d.how_experts_think_about_it && (
        <div className="p-4 bg-[#34C759]/10 border border-[#34C759]/25 rounded-2xl flex gap-3">
          <Sparkles size={18} className="text-[#34C759] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-[#34C759] mb-1">
              How Staff Engineers Frame It
            </p>
            <p className="text-xs text-text-primary leading-relaxed">
              {d.how_experts_think_about_it}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
