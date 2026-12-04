"""Post-session analysis and FAANG readiness evaluation."""
from __future__ import annotations

import json

from services.assessor.normalizer import personalize_list, personalize_text
from services.assessor.prompts import (
    FAANG_FEEDBACK_SYSTEM,
    FAANG_FEEDBACK_TEMPLATE,
    SESSION_ANALYSIS_SYSTEM,
    SESSION_ANALYSIS_TEMPLATE,
)
from services.json_utils import extract_json
from services.llm import chat


async def analyze_session(
    topic: str,
    responses: list[dict],
    model: str | None = None,
) -> dict:
    qa_lines = []
    for i, r in enumerate(responses):
        score_str = f"{r.get('total', '?')}/100" if r.get("total") is not None else "not scored"
        qa_lines.append(
            f"Q{i+1} [{r.get('topic', topic)} | {r.get('difficulty', '?')} | {score_str}]:\n"
            f"  Question: {r.get('question', '')}\n"
            f"  Answer:   {r.get('transcript') or '(no answer given)'}\n"
            f"  Feedback: {r.get('llm_feedback') or '(none)'}"
        )

    raw = await chat(
        [
            {"role": "system", "content": SESSION_ANALYSIS_SYSTEM},
            {
                "role": "user",
                "content": SESSION_ANALYSIS_TEMPLATE.format(
                    topic=topic,
                    qa_block="\n\n".join(qa_lines),
                ),
            },
        ],
        model=model,
    )
    return json.loads(extract_json(raw))


async def faang_feedback(
    topic: str,
    responses: list[dict],
    model: str | None = None,
) -> dict:
    """Generate a personalised FAANG-level readiness report using the LLM."""
    scored = [r for r in responses if r.get("total") is not None]
    if not scored:
        return {"error": "No scored responses found for this session."}

    def avg(key: str) -> float:
        return sum(float(r.get(key) or 0) for r in scored) / len(scored)

    avg_technical = avg("technical_correctness")
    avg_depth = avg("depth_completeness")
    avg_clarity = avg("communication_clarity")
    avg_process = avg("problem_solving")
    avg_total = avg("total")

    qa_lines = []
    for i, r in enumerate(responses):
        score_str = f"{r.get('total', '?')}/100" if r.get("total") is not None else "not scored"
        dim_str = (
            f"Technical={r.get('technical_correctness', '?')}/40  "
            f"Depth={r.get('depth_completeness', '?')}/25  "
            f"Clarity={r.get('communication_clarity', '?')}/20  "
            f"Process={r.get('problem_solving', '?')}/15"
        )
        qa_lines.append(
            f"Q{i+1} [{r.get('topic', topic)} | {r.get('difficulty', '?')} | {score_str}]\n"
            f"  Scores: {dim_str}\n"
            f"  Question: {r.get('question', '')}\n"
            f"  Your answer: {r.get('transcript') or '(no answer given)'}\n"
            f"  Rubric feedback: {r.get('llm_feedback') or '(none)'}"
        )

    raw = await chat(
        [
            {"role": "system", "content": FAANG_FEEDBACK_SYSTEM},
            {
                "role": "user",
                "content": FAANG_FEEDBACK_TEMPLATE.format(
                    topic=topic,
                    avg_technical=avg_technical,
                    avg_depth=avg_depth,
                    avg_clarity=avg_clarity,
                    avg_process=avg_process,
                    avg_total=avg_total,
                    qa_block="\n\n".join(qa_lines),
                ),
            },
        ],
        model=model,
    )

    data = json.loads(extract_json(raw))

    def _p(v: str) -> str:
        return personalize_text(v) if isinstance(v, str) else v

    def _pl(v) -> list:
        return personalize_list(v) if isinstance(v, list) else []

    dim_fb = data.get("dimension_feedback", {})
    for dim_key in (
        "technical_correctness",
        "depth_completeness",
        "communication_clarity",
        "problem_solving",
    ):
        if dim_key in dim_fb:
            d = dim_fb[dim_key]
            d["assessment"] = _p(d.get("assessment", ""))
            d["top_gap"] = _p(d.get("top_gap", ""))
            d["fix"] = _p(d.get("fix", ""))

    return {
        "hiring_verdict": _p(data.get("hiring_verdict", "")),
        "overall_impression": _p(data.get("overall_impression", "")),
        "dimension_feedback": dim_fb,
        "interview_specific_gaps": _pl(data.get("interview_specific_gaps")),
        "two_week_action_plan": [
            {"day": item.get("day", ""), "action": _p(item.get("action", ""))}
            for item in (data.get("two_week_action_plan") or [])
        ],
        "one_thing_to_do_today": _p(data.get("one_thing_to_do_today", "")),
    }
