"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DailyMissionCard,
  DailyQuestAndRevisions,
  LearningOverviewCards,
  QuestionBankBoard,
  RecentSessionsPanel,
  StatsSummaryRow,
  TopicRadar,
} from "@/components/dashboard";
import { Card, PageHeader, PageShell, Section } from "@/components/ui/Shell";
import { api, type ModelGroupsResponse } from "@/lib/api";
import type {
  LearningProfileState,
  Session,
  Stats,
  TopicMastery,
} from "@/types/api";

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [learningState, setLearningState] = useState<LearningProfileState | null>(null);
  const [mastery, setMastery] = useState<TopicMastery[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [topics, setTopics] = useState<{ topic: string; count: number }[]>([]);
  const [companies, setCompanies] = useState<{ company: string; count: number }[]>([]);
  const [modelGroups, setModelGroups] = useState<ModelGroupsResponse | null>(null);

  const [selectedTopic, setSelectedTopic] = useState("random");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [followUpMode, setFollowUpMode] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    Promise.all([
      api.getStats(),
      api.getMastery(),
      api.getSessions(),
      api.listTopics(),
      api.listCompanies(),
      api.getModels(),
      api.getLearningState(),
    ])
      .then(([s, m, sess, t, c, mg, ls]) => {
        setStats(s);
        setMastery(m);
        setSessions(sess);
        setTopics(t);
        setCompanies(c);
        setModelGroups(mg);
        setLearningState(ls as LearningProfileState);
        const saved = localStorage.getItem("selectedModel");
        setSelectedModel(
          saved && [...mg.ollama, ...mg.deepseek, ...mg.gemini].includes(saved)
            ? saved
            : mg.default,
        );
      })
      .catch(() => {});
  }, []);

  function handleModelChange(model: string) {
    setSelectedModel(model);
    localStorage.setItem("selectedModel", model);
  }

  async function handleStart() {
    setStarting(true);
    setStartError("");
    try {
      const res = await api.startSession(
        selectedTopic,
        selectedModel,
        selectedCompany,
        undefined,
        followUpMode,
      );
      const label =
        selectedCompany === "all"
          ? selectedTopic
          : `${selectedCompany} · ${selectedTopic}`;
      router.push(`/interview/${res.session_id}?topic=${encodeURIComponent(label)}`);
    } catch (error: unknown) {
      setStartError(
        error instanceof Error
          ? error.message
          : "Could not start the interview. Check that the backend and Ollama are running.",
      );
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-0">
      <PageShell>
        <PageHeader title="Home" className="mb-4" />

        <DailyMissionCard
          topics={topics}
          companies={companies}
          modelGroups={modelGroups}
          selectedCompany={selectedCompany}
          selectedTopic={selectedTopic}
          selectedModel={selectedModel}
          followUpMode={followUpMode}
          starting={starting}
          startError={startError}
          onCompanyChange={setSelectedCompany}
          onTopicChange={setSelectedTopic}
          onModelChange={handleModelChange}
          onToggleFollowUpMode={() => setFollowUpMode((v) => !v)}
          onStart={handleStart}
        />

        {learningState && <LearningOverviewCards learningState={learningState} />}

        {learningState && (
          <DailyQuestAndRevisions
            learningState={learningState}
            onOpenQuestion={(id) => router.push(`/practice/${id}`)}
          />
        )}

        {stats && <StatsSummaryRow stats={stats} mastery={mastery} />}

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {mastery.length > 0 && (
            <Section
              title="Topic mastery"
              description="Your rolling average score per topic."
            >
              <Card hover={false} className="p-0 overflow-hidden">
                <div className="p-5">
                  <TopicRadar data={mastery} />
                </div>
              </Card>
            </Section>
          )}

          <RecentSessionsPanel
            sessions={sessions}
            onViewAll={() => router.push("/sessions")}
            onOpenSession={(id) => router.push(`/dashboard/session/${id}`)}
            onStartFirst={() => router.push("/dashboard")}
          />
        </div>

        <QuestionBankBoard />
      </PageShell>
    </div>
  );
}
