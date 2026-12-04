"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, RefreshCw, Search, Trash2, X } from "lucide-react";
import { SessionCard, type SessionCardState } from "@/components/sessions";
import { api } from "@/lib/api";
import type { Session } from "@/types/api";

const DEFAULT_CARD_STATE: SessionCardState = {
  expanded: false,
  detailLoading: false,
  responses: [],
  analysisState: "idle",
  analysis: null,
  analysisError: "",
};

export default function SessionsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [cards, setCards] = useState<Record<number, SessionCardState>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const analysisModelRef = useRef<string>("");

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      setSessions(await api.getSessions());
    } catch {
      /* silently fail */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  function getCard(id: number): SessionCardState {
    return cards[id] ?? DEFAULT_CARD_STATE;
  }

  function patchCard(id: number, patch: Partial<SessionCardState>) {
    setCards((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? DEFAULT_CARD_STATE), ...patch },
    }));
  }

  async function toggleExpand(id: number) {
    const card = getCard(id);
    if (card.expanded) {
      patchCard(id, { expanded: false });
      return;
    }
    patchCard(id, { expanded: true });
    if (card.responses.length === 0) {
      patchCard(id, { detailLoading: true });
      try {
        const detail = await api.getSessionDetail(id);
        patchCard(id, { responses: detail.responses, detailLoading: false });
      } catch {
        patchCard(id, { detailLoading: false });
      }
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this session? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = sessions.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) || s.topic.toLowerCase().includes(q)
    );
  });

  async function handleDeleteAll() {
    if (
      !confirm(
        `Delete all ${filtered.length} session${filtered.length > 1 ? "s" : ""}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setDeletingAll(true);
    try {
      await api.deleteAllSessions(filtered.map((s) => s.id));
      setSessions((prev) => prev.filter((s) => !filtered.find((f) => f.id === s.id)));
    } finally {
      setDeletingAll(false);
    }
  }

  async function handleAnalyze(id: number) {
    const card = getCard(id);
    if (card.analysisState === "loading") return;
    patchCard(id, {
      analysisState: "loading",
      analysisError: "",
      expanded: true,
    });
    if (card.responses.length === 0) {
      try {
        const detail = await api.getSessionDetail(id);
        patchCard(id, { responses: detail.responses });
      } catch {
        /* ignore */
      }
    }
    try {
      const result = await api.analyzeSession(
        id,
        analysisModelRef.current || undefined,
      );
      patchCard(id, { analysisState: "done", analysis: result });
    } catch (err) {
      patchCard(id, {
        analysisState: "error",
        analysisError: err instanceof Error ? err.message : "Analysis failed.",
      });
    }
  }

  return (
    <main className="app-page min-h-screen bg-surface-0 text-text-primary">
      <div className="session-list-header app-muted-material border-b border-border-subtle">
        <div className="max-w-5xl mx-auto px-4 py-5 flex flex-wrap items-center gap-3 sm:px-6">
          <div className="flex-1">
            <h1 className="app-page-title">Sessions</h1>
            <p className="text-xs text-text-muted mt-0.5">
              {sessions.length} total
              {filtered.length !== sessions.length ? `, ${filtered.length} shown` : ""}
            </p>
          </div>
          {filtered.length > 0 && (
            <button
              onClick={handleDeleteAll}
              disabled={deletingAll}
              className="app-control flex items-center gap-1.5 px-3 rounded-lg bg-status-error/10 border border-status-error/25 text-status-error hover:bg-status-error/12 text-xs transition-colors disabled:opacity-50"
            >
              {deletingAll ? (
                <RefreshCw size={12} className="animate-spin" />
              ) : (
                <Trash2 size={12} />
              )}
              Delete {filtered.length > 1 ? `all ${filtered.length}` : "session"}
            </button>
          )}
        </div>
        <div className="max-w-5xl mx-auto px-4 pb-4 sm:px-6">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              type="search"
              aria-label="Search sessions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions by title or topic…"
              className="app-control w-full pl-9 pr-12 py-2 bg-surface-1 border border-border-default rounded-xl text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/35 transition-colors"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear session search"
                className="absolute right-0 grid h-11 w-11 place-items-center top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-5 space-y-4 sm:px-6">
        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-surface-1 border border-border-subtle animate-pulse"
              />
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Mic size={40} className="text-text-muted mb-4" />
            <p className="text-text-secondary font-medium">
              {query ? "No sessions match your search." : "No sessions yet."}
            </p>
            {!query && (
              <button
                onClick={() => router.push("/dashboard")}
                className="mt-4 px-4 py-2 rounded-xl bg-accent hover:bg-accent-bright text-sm font-medium transition-colors"
              >
                Start your first interview
              </button>
            )}
          </div>
        )}

        {!loading &&
          filtered.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              state={getCard(s.id)}
              deleting={deletingId === s.id}
              onToggleExpand={() => void toggleExpand(s.id)}
              onOpenFeedback={() => router.push(`/dashboard/session/${s.id}`)}
              onAnalyze={() => void handleAnalyze(s.id)}
              onDelete={() => void handleDelete(s.id)}
            />
          ))}
      </div>
    </main>
  );
}
