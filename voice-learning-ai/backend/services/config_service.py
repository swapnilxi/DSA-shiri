"""Runtime configuration, health checks, and provider testing services."""
from __future__ import annotations

import asyncio
import time

import httpx
from fastapi import HTTPException

from config import settings
from services.env_store import DEFAULT_ENV_PATH, upsert_env
from services.llm import DEEPSEEK_MODELS, GEMINI_MODELS, ollama_models

WHISPER_MODELS = {"tiny", "base", "small", "medium", "large-v3", "large-v3-turbo"}
MOONSHINE_MODELS = {"moonshine/tiny", "moonshine/base"}
GROQ_STT_MODELS = {"whisper-large-v3-turbo", "whisper-large-v3", "distil-whisper-large-v3-en"}
DEEPGRAM_TTS_MODELS = {"aura-2-en-us", "aura-asteria-en", "aura-luna-en", "aura-stella-en"}
TTS_ENGINES = {"kokoro", "apple", "cartesia", "piper", "deepgram"}
STT_ENGINES = {"whisper", "moonshine", "groq", "deepgram"}
CARTESIA_MODELS = {"sonic-2", "sonic-english"}
DEEPGRAM_STT_MODELS = {"nova-3", "nova-2", "base"}


async def get_health_status() -> dict:
    ol_models = await asyncio.to_thread(ollama_models)
    return {
        "status": "ok",
        "ollama_model": settings.ollama_model,
        "ollama_available": len(ol_models) > 0,
        "available_models": ol_models,
        "whisper_model": settings.whisper_model,
        "tts_engine": settings.tts_engine,
        "tts_voice": settings.tts_voice,
        "deepseek_configured": bool(settings.deepseek_api_key),
        "gemini_configured": bool(settings.gemini_api_key),
        "cartesia_configured": bool(settings.cartesia_api_key),
        "cartesia_model": settings.cartesia_model,
        "cartesia_voice_id": settings.cartesia_voice_id,
        "deepgram_configured": bool(settings.deepgram_api_key),
        "deepgram_model": settings.deepgram_model,
        "stt_engine": settings.stt_engine,
        "moonshine_model": settings.moonshine_model,
        "groq_configured": bool(settings.groq_api_key),
        "groq_stt_model": settings.groq_stt_model,
        "deepgram_stt_model": settings.deepgram_stt_model,
    }


async def get_grouped_models() -> dict:
    ol = await asyncio.to_thread(ollama_models)
    return {
        "ollama": ol,
        "deepseek": sorted(DEEPSEEK_MODELS),
        "deepseek_configured": bool(settings.deepseek_api_key),
        "gemini": sorted(GEMINI_MODELS),
        "gemini_configured": bool(settings.gemini_api_key),
        "default": settings.ollama_model,
    }


def get_current_settings() -> dict:
    return {
        "ollama_model": settings.ollama_model,
        "stt_engine": settings.stt_engine,
        "tts_engine": settings.tts_engine,
        "whisper_model": settings.whisper_model,
        "moonshine_model": settings.moonshine_model,
        "tts_voice": settings.tts_voice,
        "deepseek_configured": bool(settings.deepseek_api_key),
        "gemini_configured": bool(settings.gemini_api_key),
        "cartesia_configured": bool(settings.cartesia_api_key),
        "deepgram_configured": bool(settings.deepgram_api_key),
        "groq_configured": bool(settings.groq_api_key),
    }


def persist_setting(env_key: str, attr_name: str, value: str, env_path: str = DEFAULT_ENV_PATH) -> None:
    upsert_env(env_path, env_key, value)
    setattr(settings, attr_name, value)


async def test_llm_connection(provider: str, model: str, api_key: str | None = None) -> dict:
    norm_provider = provider.strip().lower()
    norm_model = (model or "").strip()

    if norm_provider == "gemini":
        resolved_key = (api_key or settings.gemini_api_key or "").strip()
        base_url = settings.gemini_base_url
        key_label = "Gemini"
    elif norm_provider == "deepseek":
        resolved_key = (api_key or settings.deepseek_api_key or "").strip()
        base_url = settings.deepseek_base_url
        key_label = "DeepSeek"
    else:
        raise HTTPException(400, "provider must be 'gemini' or 'deepseek'")

    if not resolved_key:
        return {
            "ok": False,
            "provider": norm_provider,
            "model": norm_model,
            "message": f"No {key_label} API key to test — add or paste one first.",
        }
    if not norm_model:
        return {
            "ok": False,
            "provider": norm_provider,
            "model": norm_model,
            "message": "Pick a model to test.",
        }

    headers = {"Authorization": f"Bearer {resolved_key}", "Content-Type": "application/json"}
    payload = {"model": norm_model, "messages": [{"role": "user", "content": "ping"}], "max_tokens": 8}

    start = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{base_url}/chat/completions", headers=headers, json=payload)
        latency_ms = int((time.perf_counter() - start) * 1000)
    except Exception as exc:
        return {
            "ok": False,
            "provider": norm_provider,
            "model": norm_model,
            "message": f"Could not reach {key_label}: {exc}",
        }

    if resp.status_code == 200:
        try:
            served = resp.json().get("model", norm_model)
        except Exception:
            served = norm_model
        return {
            "ok": True,
            "provider": norm_provider,
            "model": served,
            "latency_ms": latency_ms,
            "message": f"✓ {key_label} key works — '{served}' replied in {latency_ms}ms.",
        }

    detail = ""
    try:
        err = resp.json()
        detail = (err.get("error", {}) or {}).get("message") or err.get("message") or ""
    except Exception:
        detail = ""
    detail = (detail or resp.text or "").strip()[:300]

    detail_lower = detail.lower()
    if resp.status_code in (401, 403) or (resp.status_code == 400 and "api key" in detail_lower):
        hint = "The API key looks invalid or lacks access."
    elif resp.status_code == 404:
        hint = "This model isn't available for this key — try another model."
    elif resp.status_code == 429:
        hint = "Rate limit or quota exceeded — try again shortly."
    else:
        hint = ""
    message = f"{key_label} returned HTTP {resp.status_code}. {detail}".strip()
    if hint:
        message += f" ({hint})"
    return {
        "ok": False,
        "provider": norm_provider,
        "model": norm_model,
        "status_code": resp.status_code,
        "message": message,
    }
