import type {
  CodeSubmissionResponse,
  DsaSubmissionRecord,
  FollowupTurn,
  LearningProfileState,
  PracticeFollowupResponse,
  Question,
  TopicProgress,
} from "@/types/api";
import { jsonPost, request } from "./client";

export type PracticeSectionType =
  | "hints"
  | "concepts"
  | "approach"
  | "sample_answer"
  | "followups"
  | "quiz"
  | "deep_dive";

export interface AnalyseAnswerResponse {
  what_you_got_right: string;
  key_gaps: string[];
  misconceptions: string[];
  mini_lesson: string;
  next_steps: string[];
  stronger_answer_outline: string;
}

export const practiceApi = {
  getPracticeQuestion: (id: number) => request<Question>(`/practice/${id}`),

  generatePracticeContent: (
    questionId: number,
    type: PracticeSectionType,
    model?: string,
  ) =>
    jsonPost<{ type: string; content: unknown }>(`/practice/${questionId}/generate`, {
      type,
      model,
    }),

  practiceChat: (
    questionId: number,
    message: string,
    history: { role: string; content: string }[],
    model?: string,
  ) =>
    jsonPost<{ reply: string }>(`/practice/${questionId}/chat`, {
      message,
      history,
      model,
    }),

  practiceFollowup: (
    questionId: number,
    opts: {
      history: FollowupTurn[];
      model?: string;
      answerText?: string;
      audio?: Blob;
    },
  ) => {
    const fd = new FormData();
    fd.append("history", JSON.stringify(opts.history ?? []));
    if (opts.model) fd.append("model", opts.model);
    if (opts.answerText) fd.append("answer_text", opts.answerText);
    if (opts.audio) fd.append("audio", opts.audio, "followup.webm");
    return request<PracticeFollowupResponse>(`/practice/${questionId}/followup`, {
      method: "POST",
      body: fd,
    });
  },

  analyseAnswer: (
    questionId: number,
    transcript: string,
    scores: Record<string, number>,
    model?: string,
  ) =>
    jsonPost<AnalyseAnswerResponse>(`/practice/${questionId}/analyse-answer`, {
      transcript,
      scores,
      model,
    }),

  submitPythonCode: (
    questionId: number,
    code: string,
    opts?: { hints_used?: number; model?: string },
  ) =>
    jsonPost<CodeSubmissionResponse>(`/practice/${questionId}/submit-code`, {
      code,
      hints_used: opts?.hints_used ?? 0,
      model: opts?.model,
    }),

  getQuestionSubmissions: (questionId: number) =>
    request<DsaSubmissionRecord[]>(`/practice/${questionId}/submissions`),

  getLearningState: () =>
    request<LearningProfileState>("/practice/user/learning-state"),

  getTopicProgress: () => request<TopicProgress[]>("/practice/user/topic-progress"),
};
