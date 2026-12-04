/**
 * Browser-side HTTP/WS transport primitives.
 * Talks only to this origin's `/api` proxy so FastAPI host & keys stay server-side.
 */
export const API = "/api";

export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, { ...init, cache: "no-store" });
  const text = await res.text();

  if (!res.ok) {
    let message = text || `Request failed with ${res.status}`;
    let code: string | undefined;
    try {
      const parsed = JSON.parse(text) as {
        detail?: unknown;
        error?: { message?: string; code?: string };
      };
      const detail = parsed.error?.message ?? parsed.detail;
      code = parsed.error?.code;
      if (typeof detail === "string" && detail) message = detail;
    } catch {
      // Non-JSON error bodies are surfaced verbatim.
    }
    throw new ApiError(message, res.status, code);
  }

  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export function jsonPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function jsonPut<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
