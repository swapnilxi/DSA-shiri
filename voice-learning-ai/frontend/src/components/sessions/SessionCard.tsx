"use client";

import {
  BrainCircuit,
  Calendar,
  ChevronDown,
  ChevronRight,
  Eye,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatDate, scoreBg, scoreColor } from "@/lib/constants";
import type { Session, SessionAnalysis, SessionResponse } from "@/types/api";
import { SessionInlineAnalysis } from "./SessionInlineAnalysis";
import { SessionResponsesGrid } from "./SessionResponsesGrid";

const STATUS_CHIP: Record<string, string> = {
  completed: "bg-status-ok/10 text-status-ok border-status-ok/30",
  active: "bg-accent/40 text-accent border-accent/25",
  abandoned: "bg-surface-2 text-text-muted border-border-default",
};

export interface SessionCardState {
  expanded: boolean;
  detailLoading: boolean;
  responses: SessionResponse[];
  analysisState: "idle" | "loading" | "done" | "error";
  analysis: SessionAnalysis | null;
  analysisError: string;
}

export interface SessionCardProps {
  session: Session;
  state: SessionCardState;
  deleting: boolean;
  onToggleExpand: () => void;
  onOpenFeedback: () => void;
  onAnalyze: () => void;
  onDelete: () => void;
}

export function SessionCard({
  session,
  state,
  deleting,
  onToggleExpand,
  onOpenFeedback,
  onAnalyze,
  onDelete,
}: SessionCardProps) {
  return (
    <div
      className={`rounded-2xl border transition-all ${scoreBg(session.total_score)} overflow-hidden`}
    >
      <div
        className="p-4 flex items-center gap-3 cursor-pointer hover:bg-surface-1/40 transition-colors"
        onClick={onToggleExpand}
      >
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-surface-1/70 border ${scoreBg(session.total_score)}`}
        >
          <span className={`text-base font-bold ${scoreColor(session.total_score)}`}>
            {session.total_score != null ? session.total_score.toFixed(0) : "—"}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-primary truncate">
            {session.title}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-xs text-text-muted">
              <Calendar size={11} /> {formatDate(session.started_at)}
            </span>
            {session.topic && session.topic !== "random" && (
              <span className="text-xs text-accent bg-accent/30 border border-accent/25 rounded px-1.5 py-0.5 truncate max-w-[140px]">
                {session.topic}
              </span>
            )}
            <span
              className={`text-xs border rounded px-1.5 py-0.5 capitalize ${STATUS_CHIP[session.status] ?? STATUS_CHIP.abandoned}`}
            >
              {session.status}
            </span>
            {session.follow_up_mode && (
              <span className="text-xs text-status-ok bg-status-ok/10 border border-status-ok/30 rounded px-1.5 py-0.5">
                Follow-up
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenFeedback();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-accent/50 border border-border-default hover:border-accent/35 text-xs text-text-secondary hover:text-accent transition-all"
            title="View detailed feedback"
          >
            <Eye size={12} /> Feedback
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAnalyze();
            }}
            disabled={state.analysisState === "loading"}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gold/10 hover:bg-gold/10 border border-gold/20 hover:border-accent/45 text-xs text-gold transition-all disabled:opacity-50"
            title="Generate AI evaluation"
          >
            {state.analysisState === "loading" ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : (
              <BrainCircuit size={12} />
            )}
            {state.analysisState === "loading" ? "Analyzing…" : "Analyze"}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            disabled={deleting}
            className="p-1.5 rounded-lg bg-surface-2 hover:bg-status-error/12 border border-border-default hover:border-status-error/30 text-text-muted hover:text-status-error transition-all"
            title="Delete session"
          >
            {deleting ? (
              <RefreshCw size={13} className="animate-spin" />
            ) : (
              <Trash2 size={13} />
            )}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-border-default text-text-muted hover:text-text-primary transition-all"
            title={state.expanded ? "Collapse" : "Show questions"}
          >
            {state.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>
      </div>

      <SessionInlineAnalysis
        state={state.analysisState}
        analysis={state.analysis}
        error={state.analysisError}
        onOpenFullReport={onOpenFeedback}
      />

      {state.expanded && (
        <SessionResponsesGrid
          loading={state.detailLoading}
          responses={state.responses}
        />
      )}
    </div>
  );
}
