"""Health, model discovery, and runtime configuration endpoints."""
from __future__ import annotations

import asyncio

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.config_service import (
    CARTESIA_MODELS,
    DEEPGRAM_STT_MODELS,
    DEEPGRAM_TTS_MODELS,
    GROQ_STT_MODELS,
    MOONSHINE_MODELS,
    STT_ENGINES,
    TTS_ENGINES,
    WHISPER_MODELS,
    get_current_settings,
    get_grouped_models,
    get_health_status,
    persist_setting,
    test_llm_connection,
)
from services.llm import ollama_models

router = APIRouter(tags=["config"])


class ApiKeyBody(BaseModel):
    api_key: str


class ModelBody(BaseModel):
    model: str


class EngineBody(BaseModel):
    engine: str


class CartesiaVoiceBody(BaseModel):
    voice_id: str


class TestLLMKeyBody(BaseModel):
    provider: str
    model: str
    api_key: str | None = None


@router.get("/health")
async def health():
    return await get_health_status()


@router.get("/models")
async def get_models():
    """All available models grouped by provider."""
    return await get_grouped_models()


@router.get("/settings")
async def get_settings():
    """Current app configuration (engines, models, key status)."""
    return get_current_settings()


@router.post("/config/tts-engine")
async def save_tts_engine(body: EngineBody):
    engine = body.engine.strip().lower()
    if engine not in TTS_ENGINES:
        raise HTTPException(
            400, "TTS engine must be 'kokoro', 'piper', 'cartesia', 'deepgram', or 'apple'"
        )
    persist_setting("TTS_ENGINE", "tts_engine", engine)
    return {"ok": True, "engine": engine}


@router.post("/config/ollama-model")
async def save_ollama_model(body: ModelBody):
    installed_models = await asyncio.to_thread(ollama_models)
    if body.model not in installed_models:
        raise HTTPException(
            400,
            f"Ollama model '{body.model}' is not installed. Available models: {installed_models}",
        )
    persist_setting("OLLAMA_MODEL", "ollama_model", body.model)
    return {"ok": True, "model": body.model}


@router.post("/config/deepseek-key")
async def save_deepseek_key(body: ApiKeyBody):
    persist_setting("DEEPSEEK_API_KEY", "deepseek_api_key", body.api_key)
    return {"ok": True, "configured": bool(body.api_key)}


@router.delete("/config/deepseek-key")
async def remove_deepseek_key():
    persist_setting("DEEPSEEK_API_KEY", "deepseek_api_key", "")
    return {"ok": True, "configured": False}


@router.post("/config/gemini-key")
async def save_gemini_key(body: ApiKeyBody):
    persist_setting("GEMINI_API_KEY", "gemini_api_key", body.api_key)
    return {"ok": True, "configured": bool(body.api_key)}


@router.delete("/config/gemini-key")
async def remove_gemini_key():
    persist_setting("GEMINI_API_KEY", "gemini_api_key", "")
    return {"ok": True, "configured": False}


@router.post("/config/test-llm")
async def test_llm_key(body: TestLLMKeyBody):
    return await test_llm_connection(body.provider, body.model, body.api_key)


@router.post("/config/cartesia-voice")
async def save_cartesia_voice(body: CartesiaVoiceBody):
    voice_id = body.voice_id.strip()
    if not voice_id:
        raise HTTPException(400, "voice_id cannot be empty")
    persist_setting("CARTESIA_VOICE_ID", "cartesia_voice_id", voice_id)
    return {"ok": True, "voice_id": voice_id}


@router.post("/config/cartesia-model")
async def save_cartesia_model(body: ModelBody):
    if body.model not in CARTESIA_MODELS:
        raise HTTPException(400, "Cartesia model must be 'sonic-2' or 'sonic-english'")
    persist_setting("CARTESIA_MODEL", "cartesia_model", body.model)
    return {"ok": True, "model": body.model}


@router.post("/config/cartesia-key")
async def save_cartesia_key(body: ApiKeyBody):
    persist_setting("CARTESIA_API_KEY", "cartesia_api_key", body.api_key)
    return {"ok": True, "configured": bool(body.api_key)}


@router.delete("/config/cartesia-key")
async def remove_cartesia_key():
    persist_setting("CARTESIA_API_KEY", "cartesia_api_key", "")
    return {"ok": True, "configured": False}


@router.post("/config/whisper-model")
async def save_whisper_model(body: ModelBody):
    if body.model not in WHISPER_MODELS:
        raise HTTPException(400, f"Whisper model must be one of: {sorted(WHISPER_MODELS)}")
    persist_setting("WHISPER_MODEL", "whisper_model", body.model)
    import services.stt as _stt_mod
    _stt_mod._whisper_model = None
    return {"ok": True, "model": body.model}


@router.post("/config/moonshine-model")
async def save_moonshine_model(body: ModelBody):
    if body.model not in MOONSHINE_MODELS:
        raise HTTPException(400, "Moonshine model must be 'moonshine/tiny' or 'moonshine/base'")
    persist_setting("MOONSHINE_MODEL", "moonshine_model", body.model)
    import services.stt as _stt_mod
    _stt_mod._moonshine_model = None
    return {"ok": True, "model": body.model}


@router.post("/config/groq-key")
async def save_groq_key(body: ApiKeyBody):
    persist_setting("GROQ_API_KEY", "groq_api_key", body.api_key)
    return {"ok": True, "configured": bool(body.api_key)}


@router.delete("/config/groq-key")
async def remove_groq_key():
    persist_setting("GROQ_API_KEY", "groq_api_key", "")
    return {"ok": True, "configured": False}


@router.post("/config/groq-stt-model")
async def save_groq_stt_model(body: ModelBody):
    if body.model not in GROQ_STT_MODELS:
        raise HTTPException(400, f"Groq STT model must be one of: {sorted(GROQ_STT_MODELS)}")
    persist_setting("GROQ_STT_MODEL", "groq_stt_model", body.model)
    return {"ok": True, "model": body.model}


@router.post("/config/stt-engine")
async def save_stt_engine(body: EngineBody):
    engine = body.engine.strip().lower()
    if engine not in STT_ENGINES:
        raise HTTPException(400, "STT engine must be 'whisper', 'moonshine', 'groq', or 'deepgram'")
    persist_setting("STT_ENGINE", "stt_engine", engine)
    return {"ok": True, "engine": engine}


@router.post("/config/deepgram-stt-model")
async def save_deepgram_stt_model(body: ModelBody):
    if body.model not in DEEPGRAM_STT_MODELS:
        raise HTTPException(400, "Deepgram STT model must be 'nova-3', 'nova-2', or 'base'")
    persist_setting("DEEPGRAM_STT_MODEL", "deepgram_stt_model", body.model)
    return {"ok": True, "model": body.model}


@router.post("/config/deepgram-key")
async def save_deepgram_key(body: ApiKeyBody):
    persist_setting("DEEPGRAM_API_KEY", "deepgram_api_key", body.api_key)
    return {"ok": True, "configured": bool(body.api_key)}


@router.delete("/config/deepgram-key")
async def remove_deepgram_key():
    persist_setting("DEEPGRAM_API_KEY", "deepgram_api_key", "")
    return {"ok": True, "configured": False}


@router.post("/config/deepgram-model")
async def save_deepgram_model(body: ModelBody):
    if body.model not in DEEPGRAM_TTS_MODELS:
        raise HTTPException(
            400, f"Unknown Deepgram model. Choose from: {sorted(DEEPGRAM_TTS_MODELS)}"
        )
    persist_setting("DEEPGRAM_MODEL", "deepgram_model", body.model)
    return {"ok": True, "model": body.model}
