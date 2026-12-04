"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  ChevronDown,
  Mic,
  SendHorizontal,
  Square,
  Volume2,
} from "lucide-react";
import { Waveform } from "@/components/interview/Waveform";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { api } from "@/lib/api";
import { renderMarkdown } from "@/lib/markdown";
import type { FollowupReport, FollowupTurn } from "@/types/api";
import type { ChatMsg } from "./sections/types";

export interface VoiceFollowupPanelProps {
  questionId: number;
  model: string;
}

export function VoiceFollowupPanel({ questionId, model }: VoiceFollowupPanelProps) {
  const recorder = useAudioRecorder();
  const { playBase64 } = useAudioPlayer();

  const [panelOpen, setPanelOpen] = useState(false);
  const [active, setActive] = useState(false);
  const [turns, setTurns] = useState<FollowupTurn[]>([]);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(
    'Click "Generate" to begin the multi-round deep dive.',
  );
  const [report, setReport] = useState<FollowupReport | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, report]);

  const startFollowupMode = useCallback(async () => {
    setLoading(true);
    setStatus("Composing the first probing follow-up question...");
    try {
      const res = await api.practiceFollowup(questionId, {
        history: [],
        model: model || undefined,
      });
      setActive(true);
      setTurns(res.turns);
      setMessages([{ role: "assistant", content: res.assistant_text }]);
      setReport(null);
      setInput("");
      setStatus("Speak or type your answer. Nova will evaluate and grill deeper.");
      playBase64(res.audio_b64);
    } catch (error: unknown) {
      setStatus(
        error instanceof Error ? error.message : "Could not start follow-up mode.",
      );
    } finally {
      setLoading(false);
    }
  }, [model, playBase64, questionId]);

  const submitFollowup = useCallback(
    async (opts: { text?: string; audio?: Blob }) => {
      const text = opts.text?.trim() ?? "";
      if (!opts.audio && !text) return;
      setLoading(true);
      setStatus(
        opts.audio ? "Transcribing & analyzing speech…" : "Reviewing your answer…",
      );
      try {
        const res = await api.practiceFollowup(questionId, {
          history: turns,
          model: model || undefined,
          answerText: text || undefined,
          audio: opts.audio,
        });
        setActive(true);
        setTurns(res.turns);
        setMessages((prev) => [
          ...prev,
          { role: "user", content: res.transcript },
          { role: "assistant", content: res.assistant_text },
        ]);
        setInput("");
        setReport(res.report);
        setStatus(
          res.complete
            ? `Follow-up sequence complete. Depth score: ${res.understanding_score.toFixed(0)}/100.`
            : `Understanding score: ${res.understanding_score.toFixed(0)}/100. Pushing deeper…`,
        );
        playBase64(res.audio_b64);
      } catch (error: unknown) {
        setStatus(error instanceof Error ? error.message : "Follow-up mode failed.");
      } finally {
        setLoading(false);
      }
    },
    [model, playBase64, questionId, turns],
  );

  const toggleMic = useCallback(async () => {
    if (loading) return;
    if (!active) {
      await startFollowupMode();
    }
    if (recorder.isRecording) {
      const blob = await recorder.stop();
      await submitFollowup({ audio: blob });
      return;
    }
    await recorder.start();
    setStatus("Recording… Tap mic again to submit.");
  }, [active, loading, recorder, startFollowupMode, submitFollowup]);

  return (
    <div className="arena-surface overflow-hidden">
      <button
        onClick={() => setPanelOpen((o) => !o)}
        aria-expanded={panelOpen}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] active:scale-[0.99] transition-all text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#34C759]/15 border border-[#34C759]/25 text-status-ok flex items-center justify-center">
            <BrainCircuit size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-text-primary">
                Voice follow-up
              </p>
              {active && (
                <span className="px-2 py-0.5 rounded-full bg-[#34C759]/15 border border-[#34C759]/30 text-status-ok text-[10px] font-bold">
                  Round {messages.filter((m) => m.role === "user").length}
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted">
              Practice explaining trade-offs and scale
            </p>
          </div>
        </div>
        <ChevronDown
          size={16}
          className={`text-text-muted transition-transform duration-200 ${panelOpen ? "rotate-180" : ""}`}
        />
      </button>

      {panelOpen && (
        <div className="border-t border-border-subtle p-3 sm:p-5 space-y-4 bg-white/[0.01]">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-2/60 p-2.5 rounded-2xl border border-white/[0.06]">
            <div className="flex items-center gap-2.5 flex-1 min-w-0 px-2">
              <Volume2 size={15} className="text-status-ok shrink-0" />
              <p className="text-sm text-text-secondary">{status}</p>
              {recorder.isRecording && (
                <div className="h-6 w-24 shrink-0 bg-surface-2 rounded-lg px-2 flex items-center">
                  <Waveform active={true} volume={recorder.volume} color="#34C759" />
                </div>
              )}
            </div>
            <button
              onClick={startFollowupMode}
              disabled={loading}
              className="arena-action arena-action-primary shrink-0"
            >
              {loading && !active
                ? "Preparing…"
                : active
                  ? "Restart Drill"
                  : "Start drill"}
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto space-y-3 p-4 rounded-2xl bg-surface-0/50 border border-white/[0.06]">
            {!active && (
              <div className="py-10 text-center text-text-muted space-y-2">
                <Mic size={24} className="mx-auto text-text-muted/60" />
                <p className="text-xs font-medium">
                  Click <strong className="text-text-primary">Start drill</strong> to receive
                  your first follow-up question.
                </p>
              </div>
            )}

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] text-xs sm:text-sm leading-relaxed p-3.5 ${
                    msg.role === "user"
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-[20px] rounded-br-[4px] shadow-sm"
                      : "bg-surface-2 border border-white/[0.08] text-text-primary rounded-[20px] rounded-bl-[4px] shadow-sm"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <div className="space-y-2">{renderMarkdown(msg.content)}</div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-surface-2 border border-white/[0.08] rounded-[20px] rounded-bl-[4px] px-4 py-2.5">
                  <span className="flex gap-1.5 items-center">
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

            {report && (
              <div className="p-4 bg-[#34C759]/10 border border-[#34C759]/25 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-status-ok uppercase tracking-wider">
                    Evaluation Report
                  </span>
                  <span className="text-sm font-bold text-status-ok">
                    {report.understanding_score.toFixed(0)}/100
                  </span>
                </div>
                <p className="text-xs text-text-primary leading-relaxed">
                  {report.overall_assessment}
                </p>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="flex items-end gap-2 bg-white/[0.03] border border-white/[0.08] rounded-2xl p-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !loading) {
                  e.preventDefault();
                  if (!active) await startFollowupMode();
                  else if (input.trim()) await submitFollowup({ text: input });
                }
              }}
              placeholder={
                active ? "Speak or type your answer…" : "Tap Start drill to start…"
              }
              rows={2}
              aria-label="Voice follow-up answer"
              className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs sm:text-sm text-text-primary placeholder:text-text-muted resize-none focus:outline-none"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={toggleMic}
                disabled={loading}
                className={`size-11 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 ${
                  recorder.isRecording
                    ? "bg-[#FF3B30] text-white shadow-[0_0_16px_rgba(255,59,48,0.5)] animate-pulse"
                    : "bg-white/[0.08] hover:bg-white/[0.14] text-text-primary"
                }`}
                aria-label={recorder.isRecording ? "Stop recording" : "Record audio"}
              >
                {recorder.isRecording ? <Square size={14} /> : <Mic size={16} />}
              </button>
              <button
                onClick={async () => {
                  if (!active) await startFollowupMode();
                  else await submitFollowup({ text: input });
                }}
                disabled={loading || (active && !input.trim())}
                aria-label={active ? "Send answer" : "Start drill"}
                className="size-11 rounded-full bg-[#0A84FF] hover:bg-[#0A84FF]/90 active:scale-90 disabled:opacity-30 disabled:pointer-events-none text-white flex items-center justify-center transition-all shadow-[0_2px_10px_rgba(10,132,255,0.3)]"
              >
                <SendHorizontal size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
