import type { GeneratedQuestion, ResumeEntry } from "@/types/api";
import { jsonPost, request } from "./client";

export interface GeneratedBatchResponse {
  questions: GeneratedQuestion[];
  inserted: number;
  skipped: number;
  source: string;
  model_used: string;
}

export const resumeApi = {
  generateDailyPractice: (opts: {
    categories: { name: string; count: number }[];
    company?: string;
    context?: string;
    resume_ids?: number[];
    difficulty: string;
    model: string;
  }) => jsonPost<GeneratedBatchResponse>("/resume/daily-practice", opts),

  generateQuestions: (formData: FormData) =>
    request<GeneratedBatchResponse>("/resume/generate", {
      method: "POST",
      body: formData,
    }),

  saveQuestions: (questions: GeneratedQuestion[], source?: string) =>
    jsonPost<{ inserted: number; skipped: number }>(
      "/resume/save",
      questions.map((q) => ({ ...q, source })),
    ),

  getResumeLibrary: () => request<ResumeEntry[]>("/resume/history"),

  deleteResume: (id: number) =>
    request<{ deleted: number }>(`/resume/history/${id}`, { method: "DELETE" }),

  uploadToLibrary: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ id: number; filename: string }>("/resume/upload", {
      method: "POST",
      body: fd,
    });
  },

  generateFromIds: (opts: {
    resume_ids: number[];
    num_questions: number;
    difficulty: string;
    model: string;
    topics?: string;
  }) => jsonPost<GeneratedBatchResponse>("/resume/generate-from-ids", opts),

  /** @deprecated use getResumeLibrary */
  getGenerateHistory: () => request<ResumeEntry[]>("/resume/history"),
};
