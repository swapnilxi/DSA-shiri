"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { ArenaHero } from "@/components/practice/ArenaHero";
import { ProblemLibrary, type ProblemGroup } from "@/components/practice/ProblemLibrary";
import { TopicProgressList } from "@/components/practice/TopicProgressList";
import { api } from "@/lib/api";
import type { LearningProfileState, Question, TopicProgress } from "@/types/api";

const PAGE_SIZE = 20;

export default function PracticeListPage() {
  const sentinelRef = useRef<HTMLDivElement>(null);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [learningState, setLearningState] = useState<LearningProfileState | null>(null);
  const [topicProgress, setTopicProgress] = useState<TopicProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [topicsExpanded, setTopicsExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);

    Promise.allSettled([
      api.listAllQuestions(),
      api.getLearningState(),
      api.getTopicProgress(),
    ]).then(([questionsResult, stateResult, progressResult]) => {
      if (cancelled) return;
      if (questionsResult.status === "fulfilled") {
        setQuestions(questionsResult.value);
      } else {
        setLoadFailed(true);
      }
      setLearningState(stateResult.status === "fulfilled" ? stateResult.value : null);
      setTopicProgress(progressResult.status === "fulfilled" ? progressResult.value : []);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, filterDifficulty, filterCategory, filterTopic]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const question of questions) {
      if (question.category) {
        counts.set(question.category, (counts.get(question.category) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  }, [questions]);

  const filtered = useMemo(
    () =>
      questions.filter((question) => {
        if (filterDifficulty && question.difficulty !== filterDifficulty) return false;
        if (filterCategory && question.category !== filterCategory) return false;
        if (filterTopic && question.topic !== filterTopic) return false;
        if (searchQuery) {
          const needle = searchQuery.toLowerCase();
          return (
            question.question.toLowerCase().includes(needle) ||
            question.topic.toLowerCase().includes(needle) ||
            (question.category ?? "").toLowerCase().includes(needle) ||
            (question.company ?? "").toLowerCase().includes(needle)
          );
        }
        return true;
      }),
    [questions, filterDifficulty, filterCategory, filterTopic, searchQuery],
  );

  const groups: ProblemGroup[] = useMemo(() => {
    const visible = filtered.slice(0, visibleCount);
    const topicTotals = new Map<string, number>();
    for (const question of filtered) {
      const key = question.topic || "Other";
      topicTotals.set(key, (topicTotals.get(key) ?? 0) + 1);
    }

    const result: ProblemGroup[] = [];
    const grouped = new Map<string, Question[]>();
    for (const question of visible) {
      const key = question.topic || "Other";
      let bucket = grouped.get(key);
      if (!bucket) {
        bucket = [];
        grouped.set(key, bucket);
        result.push({ topic: key, total: topicTotals.get(key) ?? 0, items: bucket });
      }
      bucket.push(question);
    }
    return result;
  }, [filtered, visibleCount]);

  const hasMore = visibleCount < filtered.length;
  const hasFilters = Boolean(
    filterDifficulty || filterCategory || filterTopic || searchQuery,
  );
  const filterSummary = [filterTopic, filterCategory, filterDifficulty]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((count) => count + PAGE_SIZE);
      },
      { threshold: 0.1 },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, visibleCount]);

  const clearFilters = () => {
    setFilterDifficulty("");
    setFilterCategory("");
    setFilterTopic("");
    setSearchQuery("");
  };

  return (
    <main className="arena-theme min-h-screen text-text-primary">
      <div className="arena-window mx-auto max-w-6xl">
        <ArenaHero state={learningState} />

        <div className="arena-library-layout">
          <aside className="arena-topics" aria-labelledby="arena-topics-title">
            <h2 id="arena-topics-title" className="arena-topics-heading">
              <ListFilter size={16} aria-hidden="true" /> Topics
            </h2>
            <button
              type="button"
              className="arena-topics-toggle"
              aria-expanded={topicsExpanded}
              aria-controls="arena-topics-options"
              onClick={() => setTopicsExpanded((expanded) => !expanded)}
            >
              <ListFilter size={16} aria-hidden="true" />
              <span>{filterTopic || "Browse by topic"}</span>
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            <div className="arena-topics-options" id="arena-topics-options" data-expanded={topicsExpanded}>
              {loading ? (
                <p className="px-2 py-3 text-sm text-text-muted">Loading topics…</p>
              ) : topicProgress.length ? (
                <TopicProgressList items={topicProgress} selected={filterTopic} onSelect={(topic) => {
                  setFilterTopic(topic);
                  setTopicsExpanded(false);
                }} />
              ) : (
                <p className="px-2 py-3 text-sm text-text-muted">No topic progress yet.</p>
              )}
            </div>
          </aside>

          <ProblemLibrary
            questionsTotal={questions.length}
            filteredTotal={filtered.length}
            groups={groups}
            categories={categories}
            loading={loading}
            loadFailed={loadFailed}
            hasMore={hasMore}
            hasFilters={hasFilters}
            filterSummary={filterSummary}
            searchQuery={searchQuery}
            filterDifficulty={filterDifficulty}
            filterCategory={filterCategory}
            sentinelRef={sentinelRef}
            onSearchChange={setSearchQuery}
            onDifficultyChange={setFilterDifficulty}
            onCategoryChange={setFilterCategory}
            onClearFilters={clearFilters}
            onRetryLoad={() => setReloadKey((key) => key + 1)}
          />
        </div>
      </div>
    </main>
  );
}
