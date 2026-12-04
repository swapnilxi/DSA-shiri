"use client";

import { BarChart2, BookOpen, Mic, Zap } from "lucide-react";
import { Card } from "@/components/ui/Shell";
import type { Stats, TopicMastery } from "@/types/api";

export function StatsSummaryRow({
  stats,
  mastery,
}: {
  stats: Stats;
  mastery: TopicMastery[];
}) {
  const items = [
    {
      label: "Missions Completed",
      value: stats.sessions_completed,
      icon: <BarChart2 size={15} className="text-accent shrink-0" />,
    },
    {
      label: "Spoken Responses",
      value: stats.total_answers,
      icon: <Mic size={15} className="text-status-ok shrink-0" />,
    },
    {
      label: "FAANG Avg Score",
      value: `${stats.avg_score.toFixed(0)}/100`,
      icon: <Zap size={15} className="text-gold shrink-0" />,
    },
    {
      label: "Mastered Topics",
      value: mastery.length,
      icon: <BookOpen size={15} className="text-text-muted shrink-0" />,
    },
  ];

  return (
    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {items.map((stat) => (
        <Card key={stat.label} hover={false} className="py-5">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-text-muted text-xs font-medium">
              {stat.icon}
              {stat.label}
            </div>
            <div className="text-xl font-bold text-text-primary tracking-tight">
              {stat.value}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
