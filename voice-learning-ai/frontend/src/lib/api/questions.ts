import type { Question } from "@/types/api";
import { jsonPost, jsonPut, request } from "./client";

export interface QuestionPayload {
  topic: string;
  question: string;
  difficulty?: string;
  company?: string;
  category?: string;
  expected_keywords?: string;
}

export const questionsApi = {
  listTopics: () => request<{ topic: string; count: number }[]>("/questions/topics"),

  listCompanies: () => request<{ company: string; count: number }[]>("/questions/companies"),

  listQuestions: (params?: {
    topic?: string;
    difficulty?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return request<Question[]>(`/questions${qs ? `?${qs}` : ""}`);
  },

  listAllQuestions: async () => {
    const questions: Question[] = [];
    const limit = 200;
    while (true) {
      const page = await questionsApi.listQuestions({ limit, offset: questions.length });
      questions.push(...page);
      if (page.length < limit) return questions;
    }
  },

  getRandomQuestions: (categories?: string[], limit = 10) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (categories && categories.length > 0) params.set("categories", categories.join(","));
    return request<Question[]>(`/questions/random?${params}`);
  },

  getPracticeSet: () => request<Question[]>("/questions/practice-set"),

  uploadQuestions: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ inserted: number; filename: string }>("/questions/upload", {
      method: "POST",
      body: fd,
    });
  },

  createQuestion: (q: QuestionPayload) =>
    jsonPost<Record<string, unknown>>("/questions/", q),

  updateQuestion: (id: number, q: QuestionPayload) =>
    jsonPut<Record<string, unknown>>(`/questions/${id}`, q),
};
