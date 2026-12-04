"use client";

import { Zap } from "lucide-react";
import { Card } from "@/components/ui/Shell";
import type { ModelGroupsResponse } from "@/lib/api";
import { DEEPSEEK_LABELS, GEMINI_LABELS } from "@/lib/constants";

export interface DailyMissionCardProps {
  topics: { topic: string; count: number }[];
  companies: { company: string; count: number }[];
  modelGroups: ModelGroupsResponse | null;
  selectedCompany: string;
  selectedTopic: string;
  selectedModel: string;
  followUpMode: boolean;
  starting: boolean;
  startError: string;
  onCompanyChange: (company: string) => void;
  onTopicChange: (topic: string) => void;
  onModelChange: (model: string) => void;
  onToggleFollowUpMode: () => void;
  onStart: () => void;
}

export function DailyMissionCard({
  topics,
  companies,
  modelGroups,
  selectedCompany,
  selectedTopic,
  selectedModel,
  followUpMode,
  starting,
  startError,
  onCompanyChange,
  onTopicChange,
  onModelChange,
  onToggleFollowUpMode,
  onStart,
}: DailyMissionCardProps) {
  const isDeepSeek = selectedModel.startsWith("deepseek-");
  const isGemini = selectedModel.startsWith("gemini-");
  const deepSeekNotConfigured =
    isDeepSeek && modelGroups?.deepseek_configured === false;
  const geminiNotConfigured = isGemini && modelGroups?.gemini_configured === false;

  return (
    <Card className="overflow-hidden">
      <div className="relative">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 max-w-[180px] bg-gradient-to-l from-accent/5 to-transparent pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-xl font-semibold tracking-tight text-text-primary">Start a voice interview</h2>
              <p className="mt-1 text-sm text-text-secondary">Choose a company, topic, and coaching model.</p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <label className="block">
                  <span className="text-[11px] text-text-muted font-medium">
                    Target company
                  </span>
                  <div className="mt-1">
                    <select
                      value={selectedCompany}
                      onChange={(e) => onCompanyChange(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 text-sm text-text-primary ring-1 ring-transparent focus:border-accent/50 focus:ring-accent/25 focus:outline-none"
                    >
                      <option value="all">All companies</option>
                      {companies.map((company) => (
                        <option key={company.company} value={company.company}>
                          {company.company} ({company.count})
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="block">
                  <span className="text-[11px] text-text-muted font-medium">
                    Topic
                  </span>
                  <div className="mt-1">
                    <select
                      value={selectedTopic}
                      onChange={(e) => onTopicChange(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 text-sm text-text-primary ring-1 ring-transparent focus:border-accent/50 focus:ring-accent/25 focus:outline-none"
                    >
                      <option value="random">Random high-yield</option>
                      {topics.map((t) => (
                        <option key={t.topic} value={t.topic}>
                          {t.topic} ({t.count})
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="block">
                  <span className="text-[11px] text-text-muted font-medium">
                    Coaching model
                  </span>
                  <div className="mt-1">
                    <select
                      value={selectedModel}
                      onChange={(e) => onModelChange(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 text-sm text-text-primary ring-1 ring-transparent focus:border-accent/50 focus:ring-accent/25 focus:outline-none"
                    >
                      {modelGroups?.ollama.length ? (
                        <optgroup label="Local (Ollama)">
                          {modelGroups.ollama.map((m) => (
                            <option key={m} value={m}>
                              {m === "qwen2.5:latest" ? "Qwen 2.5 (Local)" : m}
                            </option>
                          ))}
                        </optgroup>
                      ) : null}
                      <optgroup label="Cloud API">
                        {(
                          modelGroups?.gemini ?? [
                            "gemini-2.5-flash",
                            "gemini-flash-lite-latest",
                          ]
                        ).map((m) => (
                          <option key={m} value={m}>
                            {GEMINI_LABELS[m] ?? m}
                          </option>
                        ))}
                        {(modelGroups?.deepseek ?? ["deepseek-chat"]).map((m) => (
                          <option key={m} value={m}>
                            {DEEPSEEK_LABELS[m] ?? m}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end lg:flex-row lg:items-center lg:gap-3">
              <button
                type="button"
                onClick={onStart}
                disabled={starting || deepSeekNotConfigured || geminiNotConfigured}
                className="app-primary-action"
              >
                <Zap
                  size={16}
                  aria-hidden="true"
                />
                {starting ? "Preparing…" : "Start interview"}
              </button>

              <label className="app-control flex cursor-pointer items-center gap-2 px-2 text-sm font-medium">
                <input
                  type="checkbox"
                  role="switch"
                  checked={followUpMode}
                  onChange={onToggleFollowUpMode}
                  className="size-5 accent-accent"
                />
                Follow-up coach
              </label>
            </div>
          </div>
        </div>
      </div>

      {startError && (
        <div className="mx-5 mb-4 rounded-xl border border-status-error/30 bg-status-error/5 px-4 py-2.5">
          <p className="text-xs text-status-error">{startError}</p>
        </div>
      )}
    </Card>
  );
}
