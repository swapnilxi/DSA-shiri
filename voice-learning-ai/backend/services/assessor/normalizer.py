"""Text and list normalization helpers for assessor responses."""
from __future__ import annotations

import re

from services.json_utils import extract_json as _extract_json


def history_block(turns: list[dict]) -> str:
    if not turns:
        return "(none yet)"

    lines = []
    for turn in turns:
        lines.append(
            f"Round {turn.get('round', '?')}:\n"
            f"  Interviewer prompt: {turn.get('interviewer_prompt', '')}\n"
            f"  Candidate answer: {turn.get('candidate_answer', '')}\n"
            f"  Understanding score: {turn.get('understanding_score', '')}\n"
            f"  Coach feedback: {turn.get('coach_feedback', '')}\n"
            f"  Remaining gaps: {', '.join(turn.get('remaining_gaps', []))}"
        )
    return "\n\n".join(lines)


def clean_list(value) -> list[str]:
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    return []


def personalize_text(value) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    replacements = [
        (r"\bThe candidate has\b", "You have"),
        (r"\bThe candidate needs\b", "You need"),
        (r"\bThe candidate should\b", "You should"),
        (r"\bThe candidate can\b", "You can"),
        (r"\bThe candidate did\b", "You did"),
        (r"\bThe candidate\b", "You"),
        (r"\bthe candidate has\b", "you have"),
        (r"\bthe candidate needs\b", "you need"),
        (r"\bthe candidate should\b", "you should"),
        (r"\bthe candidate can\b", "you can"),
        (r"\bthe candidate did\b", "you did"),
        (r"\bthe candidate\b", "you"),
        (r"\bCandidate has\b", "You have"),
        (r"\bcandidate has\b", "you have"),
        (r"\bCandidate needs\b", "You need"),
        (r"\bcandidate needs\b", "you need"),
        (r"\bCandidate should\b", "You should"),
        (r"\bcandidate should\b", "you should"),
        (r"\bCandidate\b", "You"),
        (r"\bcandidate\b", "you"),
        (r"\bThey have\b", "You have"),
        (r"\bThey need\b", "You need"),
        (r"\bThey should\b", "You should"),
        (r"\bThey can\b", "You can"),
        (r"\bThey did\b", "You did"),
        (r"\bthey have\b", "you have"),
        (r"\bthey need\b", "you need"),
        (r"\bthey should\b", "you should"),
        (r"\bthey can\b", "you can"),
        (r"\bthey did\b", "you did"),
        (r"\bTheir\b", "Your"),
        (r"\btheir\b", "your"),
    ]
    for pattern, replacement in replacements:
        text = re.sub(pattern, replacement, text)
    return text


def personalize_list(value) -> list[str]:
    return [personalize_text(item) for item in clean_list(value)]


__all__ = [
    "_extract_json",
    "clean_list",
    "history_block",
    "personalize_list",
    "personalize_text",
]
