import type { AppSettings, HealthStatus } from "@/types/api";
import { jsonPost, request } from "./client";

export interface ModelGroupsResponse {
  ollama: string[];
  deepseek: string[];
  deepseek_configured: boolean;
  gemini: string[];
  gemini_configured: boolean;
  default: string;
}

export const configApi = {
  health: () => request<HealthStatus>("/health"),

  settings: () => request<AppSettings>("/settings"),

  getModels: () => request<ModelGroupsResponse>("/models"),

  saveOllamaModel: (model: string) =>
    jsonPost<{ ok: boolean; model: string }>("/config/ollama-model", { model }),

  saveTtsEngine: (engine: "kokoro" | "apple" | "cartesia" | "piper" | "deepgram") =>
    jsonPost<{ ok: boolean; engine: "kokoro" | "apple" | "cartesia" | "piper" | "deepgram" }>(
      "/config/tts-engine",
      { engine },
    ),

  saveDeepSeekKey: (api_key: string) =>
    jsonPost<{ ok: boolean; configured: boolean }>("/config/deepseek-key", { api_key }),

  removeDeepSeekKey: () =>
    request<{ ok: boolean; configured: boolean }>("/config/deepseek-key", { method: "DELETE" }),

  saveGeminiKey: (api_key: string) =>
    jsonPost<{ ok: boolean; configured: boolean }>("/config/gemini-key", { api_key }),

  removeGeminiKey: () =>
    request<{ ok: boolean; configured: boolean }>("/config/gemini-key", { method: "DELETE" }),

  testLLM: (provider: "gemini" | "deepseek", model: string, api_key?: string) =>
    jsonPost<{
      ok: boolean;
      provider: string;
      model: string;
      latency_ms?: number;
      status_code?: number;
      message: string;
    }>("/config/test-llm", { provider, model, api_key: api_key ?? "" }),

  saveCartesiaKey: (api_key: string) =>
    jsonPost<{ ok: boolean; configured: boolean }>("/config/cartesia-key", { api_key }),

  removeCartesiaKey: () =>
    request<{ ok: boolean; configured: boolean }>("/config/cartesia-key", { method: "DELETE" }),

  saveDeepgramKey: (api_key: string) =>
    jsonPost<{ ok: boolean; configured: boolean }>("/config/deepgram-key", { api_key }),

  removeDeepgramKey: () =>
    request<{ ok: boolean; configured: boolean }>("/config/deepgram-key", { method: "DELETE" }),

  saveWhisperModel: (model: string) =>
    jsonPost<{ ok: boolean; model: string }>("/config/whisper-model", { model }),

  saveMoonshineModel: (model: "moonshine/tiny" | "moonshine/base") =>
    jsonPost<{ ok: boolean; model: string }>("/config/moonshine-model", { model }),

  saveGroqKey: (api_key: string) =>
    jsonPost<{ ok: boolean; configured: boolean }>("/config/groq-key", { api_key }),

  removeGroqKey: () =>
    request<{ ok: boolean; configured: boolean }>("/config/groq-key", { method: "DELETE" }),

  saveGroqSttModel: (model: string) =>
    jsonPost<{ ok: boolean; model: string }>("/config/groq-stt-model", { model }),

  saveSttEngine: (engine: "whisper" | "moonshine" | "groq" | "deepgram") =>
    jsonPost<{ ok: boolean; engine: string }>("/config/stt-engine", { engine }),

  saveDeepgramSttModel: (model: string) =>
    jsonPost<{ ok: boolean; model: string }>("/config/deepgram-stt-model", { model }),

  saveDeepgramModel: (model: string) =>
    jsonPost<{ ok: boolean; model: string }>("/config/deepgram-model", { model }),

  saveCartesiaVoice: (voice_id: string) =>
    jsonPost<{ ok: boolean; voice_id: string }>("/config/cartesia-voice", { voice_id }),

  saveCartesiaModel: (model: "sonic-2" | "sonic-english") =>
    jsonPost<{ ok: boolean; model: string }>("/config/cartesia-model", { model }),
};
