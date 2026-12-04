"use client";

import { Badge, Card, Section } from "@/components/ui/Shell";
import type { LearningProfileState } from "@/types/api";

export interface DailyQuestAndRevisionsProps {
  learningState: LearningProfileState;
  onOpenQuestion: (questionId: number) => void;
}

export function DailyQuestAndRevisions({
  learningState,
  onOpenQuestion,
}: DailyQuestAndRevisionsProps) {
  if (!learningState.daily_quest && learningState.due_revisions.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
      {learningState.daily_quest && (
        <Section title="Daily quest">
          <Card
            hover={true}
            className="cursor-pointer"
            onClick={() => onOpenQuestion(learningState.daily_quest!.id)}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Badge variant="accent">Today&apos;s quest</Badge>
                <Badge variant="neutral">{learningState.daily_quest.topic}</Badge>
                <Badge
                  variant={
                    learningState.daily_quest.difficulty === "Easy"
                      ? "ok"
                      : learningState.daily_quest.difficulty === "Medium"
                        ? "gold"
                        : "error"
                  }
                >
                  {learningState.daily_quest.difficulty}
                </Badge>
              </div>
              <p className="text-sm font-medium text-text-primary leading-relaxed line-clamp-2">
                {learningState.daily_quest.question}
              </p>
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <span className="text-accent">→</span>
                Open in practice mode
              </div>
            </div>
          </Card>
        </Section>
      )}

      {learningState.due_revisions.length > 0 && (
        <Section
          title={`Due for revision (${learningState.due_revisions.length})`}
          description="Questions you practiced earlier and are due to revisit."
        >
          <div className="flex flex-col gap-2">
            {learningState.due_revisions.slice(0, 3).map((rev) => (
              <Card
                key={rev.id}
                hover={true}
                className="cursor-pointer"
                onClick={() => onOpenQuestion(rev.question_id)}
              >
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-text-primary leading-snug line-clamp-1">
                    {rev.question}
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-text-muted">{rev.topic}</span>
                    <Badge variant="gold" size="sm">
                      Review now
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
            {learningState.due_revisions.length > 3 && (
              <p className="text-center text-xs text-text-muted pt-1">
                +{learningState.due_revisions.length - 3} more due
              </p>
            )}
          </div>
        </Section>
      )}
    </div>
  );
}
