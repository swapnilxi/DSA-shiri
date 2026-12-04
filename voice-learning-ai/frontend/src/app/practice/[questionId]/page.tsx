"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BookOpen, Code2, MessageCircle, NotebookPen, XCircle } from "lucide-react";
import {
  NovaTutorSidebar,
  ProblemHeaderBar,
  ProblemStatementCard,
  PythonCodeEditor,
  QuestionDrawer,
  STUDY_SECTIONS,
  ScratchpadNotes,
  StudyToolsAccordion,
  VoiceFollowupPanel,
  type SectionKey,
  type SectionState,
} from "@/components/practice";
import { XpToast } from "@/components/ui/XpToast";
import { useModels } from "@/hooks/useModels";
import { api } from "@/lib/api";
import type { DsaSubmissionRecord, Question } from "@/types/api";

function createInitialSections(): Record<SectionKey, SectionState> {
  return Object.fromEntries(
    STUDY_SECTIONS.map((s) => [
      s.key,
      { open: false, generated: false, loading: false, content: null, error: null },
    ]),
  ) as Record<SectionKey, SectionState>;
}

const workspaceViews = [
  { id: "solve", label: "Solve", icon: Code2 },
  { id: "study", label: "Study", icon: BookOpen },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "coach", label: "Coach", icon: MessageCircle },
] as const;

export default function PracticePage() {
  const { questionId } = useParams<{ questionId: string }>();
  return <ProblemWorkspace key={questionId} questionId={questionId} />;
}

function ProblemWorkspace({ questionId }: { questionId: string }) {
  const router = useRouter();
  const parsedId = parseInt(questionId, 10);
  const { modelGroups, model, setModel } = useModels();

  const [question, setQuestion] = useState<Question | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sections, setSections] = useState<Record<SectionKey, SectionState>>(
    createInitialSections,
  );
  const [pastSubmissions, setPastSubmissions] = useState<DsaSubmissionRecord[]>([]);
  const [xpToast, setXpToast] = useState<{ xp: number; level: number } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [view, setView] = useState<(typeof workspaceViews)[number]["id"]>("solve");
  const workspace = useRef<HTMLElement>(null);
  const codingQuestion = !question?.category ||
    /dsa|algorithm|python|arrays|trees|linked lists|graphs|dynamic programming|recursion|trie/i.test(question.category);

  useEffect(() => {
    if (isNaN(parsedId)) {
      setLoadError("Invalid question ID");
      return;
    }
    api.getPracticeQuestion(parsedId).then(setQuestion).catch((e) => setLoadError(e.message));
    api.getQuestionSubmissions(parsedId).then(setPastSubmissions).catch(() => {});
  }, [parsedId]);

  const generateSection = useCallback(async (key: SectionKey) => {
    setSections((prev) => ({
      ...prev,
      [key]: { ...prev[key], open: true, loading: true, error: null },
    }));
    try {
      const response = await api.generatePracticeContent(parsedId, key, model || undefined);
      setSections((prev) => ({
        ...prev,
        [key]: { ...prev[key], loading: false, generated: true, content: response.content },
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Couldn’t load this study tool.";
      setSections((prev) => ({
        ...prev,
        [key]: { ...prev[key], loading: false, error: message },
      }));
    }
  }, [parsedId, model]);

  const toggleSection = (key: SectionKey) => {
    const section = sections[key];
    if (!section.generated && !section.open) {
      void generateSection(key);
      return;
    }
    setSections((prev) => ({
      ...prev,
      [key]: { ...prev[key], open: !prev[key].open },
    }));
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-surface-0 flex items-center justify-center p-6">
        <div className="bg-surface-1/90 border border-white/[0.08] rounded-[24px] p-8 max-w-md text-center backdrop-blur-xl shadow-2xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FF3B30]/15 text-[#FF3B30] flex items-center justify-center mx-auto">
            <XCircle size={28} />
          </div>
          <p className="text-sm text-text-primary font-medium">{loadError}</p>
          <button
            onClick={() => router.back()}
            className="px-5 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.12] active:scale-95 text-xs font-semibold text-text-primary transition-all"
          >
            ← Return to Practice
          </button>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-surface-0 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-2 border-[#0A84FF]/40 border-t-[#0A84FF] rounded-full animate-spin mx-auto" />
          <p className="text-xs text-text-muted font-medium tracking-wide">
            Preparing Question #{questionId}…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="arena-theme arena-workspace flex min-h-0 flex-col overflow-hidden text-text-primary">
      {xpToast && <XpToast xp={xpToast.xp} level={xpToast.level} />}

      <ProblemHeaderBar
        question={question}
        model={model}
        modelGroups={modelGroups}
        onModelChange={setModel}
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      <QuestionDrawer
        open={drawerOpen}
        currentQuestionId={parsedId}
        onClose={() => setDrawerOpen(false)}
        onSelectQuestion={(id) => router.push(`/practice/${id}`)}
      />

      <div className="arena-workspace-switcher">
        <div className="arena-segments arena-view-control" role="group" aria-label="Practice workspace">
          {workspaceViews.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              aria-controls={`practice-${id}`}
              onClick={() => {
                if (workspace.current) workspace.current.scrollTop = 0;
                setView(id);
              }}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="arena-workspace-content" data-view={view}>
        <main ref={workspace} className="arena-workspace-main" hidden={view === "coach"}>
          <div id="practice-solve" hidden={view !== "solve"} className="space-y-4">
            <ProblemStatementCard question={question} />
            <PythonCodeEditor
              questionId={parsedId}
              model={model}
              initiallyOpen={codingQuestion}
              hintsUsed={sections.hints?.generated ? 1 : 0}
              pastSubmissions={pastSubmissions}
              onSubmissionSuccess={(result, record) => {
                setPastSubmissions((prev) => [record, ...prev]);
                if (result.xp_earned > 0) {
                  setXpToast({ xp: result.xp_earned, level: result.level });
                  setTimeout(() => setXpToast(null), 4000);
                }
              }}
            />
          </div>

          <div id="practice-study" hidden={view !== "study"} className="space-y-4">
            <StudyToolsAccordion
              sections={sections}
              questionId={parsedId}
              model={model}
              onToggleSection={toggleSection}
              onRetrySection={generateSection}
            />
            <VoiceFollowupPanel questionId={parsedId} model={model} />
          </div>

          <div id="practice-notes" hidden={view !== "notes"}>
            <ScratchpadNotes storageKey={`practice_notes_${questionId}`} />
          </div>
        </main>

        <NovaTutorSidebar questionId={parsedId} model={model} />
      </div>
    </div>
  );
}
