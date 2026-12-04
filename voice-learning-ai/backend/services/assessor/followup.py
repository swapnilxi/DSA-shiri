"""Multi-round follow-up probing, teaching, and report generation."""
from __future__ import annotations

import json

from services.assessor.normalizer import (
    history_block,
    personalize_list,
    personalize_text,
)
from services.assessor.prompts import (
    FOLLOWUP_OPENING_SYSTEM,
    FOLLOWUP_OPENING_TEMPLATE,
    FOLLOWUP_REPORT_SYSTEM,
    FOLLOWUP_REPORT_TEMPLATE,
    FOLLOWUP_REVIEW_SYSTEM,
    FOLLOWUP_REVIEW_TEMPLATE,
)
from services.json_utils import extract_json
from services.llm import chat

MIN_FOLLOWUP_SCORE_TO_STOP = 86


async def generate_followup_opening(
    question: str,
    topic: str,
    category: str,
    difficulty: str,
    expected_keywords: str = "",
    model: str | None = None,
) -> dict:
    raw = await chat(
        [
            {"role": "system", "content": FOLLOWUP_OPENING_SYSTEM},
            {
                "role": "user",
                "content": FOLLOWUP_OPENING_TEMPLATE.format(
                    question=question,
                    topic=topic or "General",
                    category=category or "General",
                    difficulty=difficulty or "Medium",
                    expected_keywords=expected_keywords or "not specified",
                ),
            },
        ],
        model=model,
    )
    data = json.loads(extract_json(raw))
    return {
        "assistant_text": personalize_text(data.get("assistant_text", "")),
        "first_question": personalize_text(data.get("first_question", "")),
        "focus_areas": personalize_list(data.get("focus_areas")),
    }


async def review_followup_answer(
    question: str,
    original_answer: str,
    latest_answer: str,
    turns: list[dict],
    round_number: int,
    expected_keywords: str = "",
    model: str | None = None,
) -> dict:
    raw = await chat(
        [
            {"role": "system", "content": FOLLOWUP_REVIEW_SYSTEM},
            {
                "role": "user",
                "content": FOLLOWUP_REVIEW_TEMPLATE.format(
                    question=question,
                    expected_keywords=expected_keywords or "not specified",
                    original_answer=original_answer or "(no answer given)",
                    history_block=history_block(turns),
                    latest_answer=latest_answer or "(no answer given)",
                    round_number=round_number,
                ),
            },
        ],
        model=model,
    )
    data = json.loads(extract_json(raw))
    return {
        "understanding_score": float(data.get("understanding_score", 0)),
        "what_they_now_understand": personalize_list(data.get("what_they_now_understand")),
        "remaining_gaps": personalize_list(data.get("remaining_gaps")),
        "coach_feedback": personalize_text(data.get("coach_feedback", "")),
        "deeper_explanation": personalize_text(data.get("deeper_explanation", "")),
        "hint": personalize_text(data.get("hint", "")),
        "next_question": personalize_text(data.get("next_question", "")),
    }


async def generate_followup_report(
    question: str,
    original_answer: str,
    initial_feedback: str,
    turns: list[dict],
    expected_keywords: str = "",
    model: str | None = None,
) -> dict:
    raw = await chat(
        [
            {"role": "system", "content": FOLLOWUP_REPORT_SYSTEM},
            {
                "role": "user",
                "content": FOLLOWUP_REPORT_TEMPLATE.format(
                    question=question,
                    expected_keywords=expected_keywords or "not specified",
                    original_answer=original_answer or "(no answer given)",
                    initial_feedback=initial_feedback or "(none)",
                    history_block=history_block(turns),
                ),
            },
        ],
        model=model,
    )
    data = json.loads(extract_json(raw))
    return {
        "understanding_score": float(data.get("understanding_score", 0)),
        "overall_assessment": personalize_text(data.get("overall_assessment", "")),
        "strengths": personalize_list(data.get("strengths")),
        "remaining_gaps": personalize_list(data.get("remaining_gaps")),
        "concepts_mastered": personalize_list(data.get("concepts_mastered")),
        "concepts_to_review": personalize_list(data.get("concepts_to_review")),
        "recommended_drills": personalize_list(data.get("recommended_drills")),
        "ideal_answer_extension": personalize_text(data.get("ideal_answer_extension", "")),
    }


def should_continue_followup(
    understanding_score: float,
    round_number: int,
    max_rounds: int = 30,
) -> bool:
    if round_number >= max_rounds:
        return False
    return True


def compose_followup_message(review: dict, continue_loop: bool) -> str:
    coach = review.get("coach_feedback", "").strip()
    explanation = review.get("deeper_explanation", "").strip()
    hint = review.get("hint", "").strip()
    next_question = review.get("next_question", "").strip()

    coaching_parts = [p for p in [coach, explanation] if p]
    if hint:
        coaching_parts.append(f"💡 Hint: {hint}")
    coaching_block = " ".join(coaching_parts)

    if continue_loop and next_question:
        return f"{coaching_block}\n\nFollow-up question: {next_question}"
    return f"{coaching_block}\n\nYou've built solid depth on this question. When you're ready, click Next question."
