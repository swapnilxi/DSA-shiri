import type { Question } from "@/types/api";
import { jsonPost } from "./client";

export const interviewApi = {
  startSession: (
    topic: string,
    model?: string,
    company?: string,
    title?: string,
    followUpMode = false,
  ) =>
    jsonPost<{
      session_id: number;
      questions: Question[];
      total: number;
      follow_up_mode: boolean;
    }>("/interview/start", {
      topic,
      company,
      model_used: model,
      title,
      follow_up_mode: followUpMode,
    }),
};
