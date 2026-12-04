"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Download, Target, Trash2, Trophy } from "lucide-react";
import {
  FaangPanel,
  ResponseScoreCard,
  SessionAiAnalysisPanel,
} from "@/components/dashboard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { api } from "@/lib/api";
import { scoreColor } from "@/lib/constants";
import type { Session, SessionAnalysis, SessionResponse } from "@/types/api";

export default function SessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = Number(params.sessionId);

  const [session, setSession] = useState<Session | null>(null);
  const [responses, setResponses] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<SessionAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const storageKey = `session_analysis_${sessionId}`;

  useEffect(() => {
    api
      .getSessionDetail(sessionId)
      .then(({ session: s, responses: r }) => {
        setSession(s);
        setResponses(r);
        const cached = localStorage.getItem(storageKey);
        if (cached) {
          try {
            setAnalysis(JSON.parse(cached));
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() =>
        setError("Could not load session. Make sure the backend is running."),
      )
      .finally(() => setLoading(false));
  }, [sessionId, storageKey]);

  async function handleAnalyze() {
    setAnalysisLoading(true);
    setAnalysisError("");
    try {
      const model = localStorage.getItem("selectedModel") || undefined;
      const result = await api.analyzeSession(sessionId, model);
      setAnalysis(result);
      localStorage.setItem(storageKey, JSON.stringify(result));
    } catch (err: unknown) {
      setAnalysisError(
        err instanceof Error ? err.message : "Analysis failed. Is the backend running?",
      );
    } finally {
      setAnalysisLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-0 flex items-center justify-center text-text-secondary">
        Loading feedback…
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-surface-0 flex flex-col items-center justify-center gap-4 text-text-secondary">
        <p className="text-status-error">{error || "Session not found."}</p>
        <button
          onClick={() => router.back()}
          className="text-sm text-accent hover:underline"
        >
          ← Back
        </button>
      </div>
    );
  }

  const answered = responses.filter((r) => r.total != null);
  const avgScore = answered.length
    ? Math.round(answered.reduce((s, r) => s + r.total, 0) / answered.length)
    : null;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Sessions", href: "/sessions" },
          { label: `Session #${sessionId}` },
        ]}
      />
      <style jsx global>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          button,
          .print\\:hidden {
            display: none !important;
          }
          .bg-surface-0,
          .bg-surface-1,
          .bg-surface-2,
          .bg-black\\/30,
          .bg-black\\/20,
          .bg-black\\/25 {
            background-color: white !important;
            color: black !important;
            border-color: #e5e7eb !important;
          }
          .text-white,
          .text-text-primary,
          .text-text-secondary {
            color: #111827 !important;
          }
        }
      `}</style>

      <div className="app-page app-content min-h-screen bg-surface-0 text-text-primary">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="basis-full sm:min-w-0 sm:basis-0 sm:flex-1">
              <h1 className="app-page-title">{session.title}</h1>
              <p className="text-xs text-text-muted">
                {new Date(session.started_at).toLocaleString()} ·{" "}
                <span
                  className={`font-medium ${
                    session.status === "completed" ? "text-status-ok" : "text-status-warn"
                  }`}
                >
                  {session.status}
                </span>
              </p>
              {session.follow_up_mode && (
                <span className="inline-flex mt-2 rounded-full bg-status-ok/10 px-2.5 py-1 text-xs font-semibold text-status-ok border border-status-ok/30">
                  Follow-up mode session
                </span>
              )}
            </div>
            {session.total_score != null && (
              <div className="flex items-center gap-1.5">
                <Trophy size={18} className={scoreColor(session.total_score)} />
                <span className={`text-2xl font-bold ${scoreColor(session.total_score)}`}>
                  {session.total_score.toFixed(0)}
                </span>
                <span className="text-text-muted text-sm">/100</span>
              </div>
            )}
            <button
              onClick={() => window.print()}
              className="app-control flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 text-text-primary hover:text-white border border-border-default text-xs font-medium transition-colors"
              title="Export full session feedback & scores as PDF"
            >
              <Download size={14} /> Export PDF
            </button>
            <button
              onClick={async () => {
                if (
                  !confirm(
                    "Delete this session and all its responses? This cannot be undone.",
                  )
                ) {
                  return;
                }
                await api.deleteSession(sessionId);
                localStorage.removeItem(storageKey);
                router.push("/dashboard");
              }}
              className="app-control grid min-w-11 place-items-center rounded-lg bg-surface-2 hover:bg-status-error/12 text-text-muted hover:text-status-error border border-transparent hover:border-status-error/30 transition-colors"
              aria-label="Delete session"
            >
              <Trash2 size={15} />
            </button>
          </div>

          {answered.length > 0 && (
            <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-2 text-center sm:p-4">
                <div className="text-2xl font-bold">{responses.length}</div>
                <div className="text-xs text-text-muted mt-0.5">Questions</div>
              </div>
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-2 text-center sm:p-4">
                <div className="text-2xl font-bold">{answered.length}</div>
                <div className="text-xs text-text-muted mt-0.5">Answered</div>
              </div>
              <div className="bg-surface-1 border border-border-subtle rounded-xl p-2 text-center sm:p-4">
                <div
                  className={`text-2xl font-bold ${
                    avgScore != null ? scoreColor(avgScore) : "text-text-secondary"
                  }`}
                >
                  {avgScore ?? "—"}
                </div>
                <div className="text-xs text-text-muted mt-0.5">Avg Score</div>
              </div>
            </div>
          )}

          <FaangPanel sessionId={sessionId} responses={responses} />

          <SessionAiAnalysisPanel
            analysis={analysis}
            loading={analysisLoading}
            error={analysisError}
            responses={responses}
            onAnalyze={handleAnalyze}
          />

          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-3 flex items-center gap-2">
            <Target size={13} /> Session Responses
          </h2>

          {responses.length === 0 ? (
            <div className="bg-surface-1 border border-border-subtle rounded-2xl p-8 text-center text-text-muted">
              No responses recorded for this session.
            </div>
          ) : (
            <div className="space-y-4">
              {responses.map((r, i) => (
                <ResponseScoreCard key={r.id} response={r} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
