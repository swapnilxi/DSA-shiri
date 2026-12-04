"""Shared JSON parsing, fence-stripping, and safe-casting utilities."""
from __future__ import annotations

import json
import re
from typing import Any


def strip_fences(raw: str) -> str:
    """Strip surrounding markdown code fences (and optional `json` tag)."""
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        parts = cleaned.split("```")
        cleaned = parts[1] if len(parts) > 1 else cleaned
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
    return cleaned.strip()


def extract_json(text: str) -> str:
    """Extract the first fenced block or outermost JSON object from LLM text."""
    match = re.search(r"```(?:json)?\s*([\s\S]+?)\s*```", text)
    if match:
        return match.group(1)
    match = re.search(r"\{[\s\S]+\}", text)
    if match:
        return match.group(0)
    return text


def safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def safe_str(value: Any, default: str = "") -> str:
    return str(value) if value is not None else default


def safe_json_list(value: Any) -> str:
    if not isinstance(value, list):
        value = []
    return json.dumps([str(item) for item in value])
