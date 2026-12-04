"use client";

import { ChevronDown, RefreshCw, Sparkles } from "lucide-react";
import { ApproachContent } from "./ApproachContent";
import { ConceptsContent } from "./ConceptsContent";
import { DeepDiveContent } from "./DeepDiveContent";
import { FollowupsContent } from "./FollowupsContent";
import { HintsContent } from "./HintsContent";
import { QuizContent } from "./QuizContent";
import { SampleAnswerContent } from "./SampleAnswerContent";
import { STUDY_SECTIONS } from "./sectionConfig";
import type { QuizQuestion, SectionKey, SectionState } from "./types";

function SectionBody({
  sectionKey,
  content,
  questionId,
  model,
}: {
  sectionKey: SectionKey;
  content: unknown;
  questionId: number;
  model: string;
}) {
  if (sectionKey === "hints") return <HintsContent content={content} />;
  if (sectionKey === "concepts") return <ConceptsContent content={content} />;
  if (sectionKey === "approach") return <ApproachContent content={content} />;
  if (sectionKey === "sample_answer") return <SampleAnswerContent content={content} />;
  if (sectionKey === "followups") return <FollowupsContent content={content} />;
  if (sectionKey === "deep_dive") return <DeepDiveContent content={content} />;
  if (sectionKey === "quiz") {
    return (
      <QuizContent
        initialQuestions={content as QuizQuestion[]}
        questionId={questionId}
        model={model}
      />
    );
  }
  return null;
}

export interface StudyToolsAccordionProps {
  sections: Record<SectionKey, SectionState>;
  questionId: number;
  model: string;
  onToggleSection: (key: SectionKey) => void;
  onRetrySection: (key: SectionKey) => void;
}

export function StudyToolsAccordion({
  sections,
  questionId,
  model,
  onToggleSection,
  onRetrySection,
}: StudyToolsAccordionProps) {
  return (
    <div className="space-y-2.5">
      <h2 className="px-1 text-xl font-semibold tracking-tight">Study tools</h2>

      <div className="space-y-2">
        {STUDY_SECTIONS.map(({ key, icon, label, desc, iconBg, iconColor }) => {
          const s = sections[key];
          return (
            <div
              key={key}
              className="arena-surface overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 sm:px-5 py-3.5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${iconBg} ${iconColor}`}
                  >
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary tracking-tight truncate">
                      {label}
                    </p>
                    <p className="text-sm text-text-muted">{desc}</p>
                  </div>
                </div>

                <button
                  onClick={() => onToggleSection(key)}
                  disabled={s.loading}
                  aria-expanded={s.open}
                  aria-label={`${s.generated ? (s.open ? "Hide" : "Show") : "Generate"} ${label}`}
                  className="arena-action ml-2 shrink-0 text-accent"
                >
                  {s.loading ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" />
                      <span>Thinking…</span>
                    </>
                  ) : s.generated ? (
                    <>
                      <span>{s.open ? "Hide" : "Show"}</span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${s.open ? "rotate-180" : ""}`}
                      />
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} />
                      <span>Generate</span>
                    </>
                  )}
                </button>
              </div>

              {s.open && (
                <div className="border-t border-border-subtle px-4 sm:px-5 py-4 bg-white/[0.015]">
                  {s.error ? (
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-status-error text-xs">
                      <span className="flex-1">{s.error}</span>
                      <button onClick={() => onRetrySection(key)} className="font-bold underline">
                        Retry
                      </button>
                    </div>
                  ) : s.content !== null ? (
                    <SectionBody
                      sectionKey={key}
                      content={s.content}
                      questionId={questionId}
                      model={model}
                    />
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
