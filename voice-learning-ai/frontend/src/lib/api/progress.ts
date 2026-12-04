import type {
  DsaTopicMastery,
  FaangFeedback,
  Session,
  SessionAnalysis,
  SessionResponse,
  Stats,
  TopicMastery,
} from "@/types/api";
import { request } from "./client";

export const progressApi = {
  deleteSession: (id: number) =>
    request<{ deleted: number }>(`/progress/db/sessions/rows`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([id]),
    }),

  deleteAllSessions: (ids: number[]) =>
    request<{ deleted: number }>(`/progress/db/sessions/rows`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids),
    }),

  batchDeleteRows: (table: string, ids: number[]) =>
    request<{ deleted: number }>(`/progress/db/${table}/rows`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids),
    }),

  getDbTable: (table: string, limit = 200) =>
    request<{
      table: string;
      columns: string[];
      rows: Record<string, unknown>[];
      count: number;
    }>(`/progress/db/${table}?limit=${limit}`),

  getSessions: () => request<Session[]>("/progress/sessions"),

  getSessionDetail: (id: number) =>
    request<{ session: Session; responses: SessionResponse[] }>(
      `/progress/sessions/${id}`,
    ),

  analyzeSession: (id: number, model?: string) => {
    const qs = model ? `?model=${encodeURIComponent(model)}` : "";
    return request<SessionAnalysis>(`/progress/sessions/${id}/analyze${qs}`, {
      method: "POST",
    });
  },

  faangFeedback: (id: number, model?: string) => {
    const qs = model ? `?model=${encodeURIComponent(model)}` : "";
    return request<FaangFeedback>(`/progress/sessions/${id}/faang-feedback${qs}`, {
      method: "POST",
    });
  },

  getMastery: () => request<TopicMastery[]>("/progress/mastery"),

  /** DSA coding mastery — separate from interview mastery. */
  getDsaMastery: () => request<DsaTopicMastery[]>("/progress/dsa-mastery"),

  getStats: () => request<Stats>("/progress/stats"),
};
