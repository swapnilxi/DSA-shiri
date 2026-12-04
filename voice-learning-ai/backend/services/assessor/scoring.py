"""Answer scoring, opening greetings, and transition prompts."""
from __future__ import annotations

import json

from models.score import ScoreBreakdown
from services.assessor.normalizer import personalize_text
from services.assessor.prompts import (
    OPENING_PROMPT_TEMPLATE,
    SCORE_PROMPT_TEMPLATE,
    SYSTEM_PROMPT,
)
from services.json_utils import extract_json
from services.llm import chat


async def score_answer(
    question: str,
    transcript: str,
    expected_keywords: str = "",
    model: str | None = None,
) -> ScoreBreakdown:
    prompt = SCORE_PROMPT_TEMPLATE.format(
        question=question,
        expected_keywords=expected_keywords or "not specified",
        transcript=transcript or "(no answer given)",
    )

    raw = await chat(
        [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        model=model,
    )

    data = json.loads(extract_json(raw))
    return ScoreBreakdown(
        technical_correctness=float(data.get("technical_correctness", 0)),
        depth_completeness=float(data.get("depth_completeness", 0)),
        communication_clarity=float(data.get("communication_clarity", 0)),
        problem_solving=float(data.get("problem_solving", 0)),
        total=float(data.get("total", 0)),
        llm_feedback=personalize_text(data.get("llm_feedback", "")),
        follow_up_asked=personalize_text(data.get("follow_up_asked")),
    )


async def generate_opening(topic: str, question: str, model: str | None = None) -> str:
    prompt = OPENING_PROMPT_TEMPLATE.format(topic=topic, question=question)
    return await chat(
        [
            {"role": "system", "content": "You are a friendly but rigorous FAANG interviewer."},
            {"role": "user", "content": prompt},
        ],
        model=model,
    )


async def generate_encouragement(score: float, model: str | None = None) -> str:
    if score >= 80:
        context = "excellent answer"
    elif score >= 60:
        context = "decent answer with some gaps"
    else:
        context = "incomplete answer"

    return await chat(
        [
            {
                "role": "system",
                "content": "You are a FAANG interviewer. Give a 1-sentence neutral transition to the next question.",
            },
            {
                "role": "user",
                "content": f"The candidate gave a {context} (score: {score:.0f}/100). Transition naturally.",
            },
        ],
        model=model,
    )
