"""Multi-round voice/text follow-up drill orchestration for practice mode."""
from __future__ import annotations

import base64
import json
from typing import Optional

from fastapi import HTTPException, UploadFile

from services import assessor, stt, tts


def followup_should_continue(round_number: int, understanding_score: float) -> bool:
    if round_number >= 5:
        return False
    if round_number < 2:
        return True
    return understanding_score < 86


def followup_text(review: dict, continue_loop: bool) -> str:
    return assessor.compose_followup_message(review, continue_loop)


async def _synthesize_optional_audio(text: str) -> str | None:
    try:
        audio_bytes = await tts.speak(text)
        return base64.b64encode(audio_bytes).decode("utf-8")
    except Exception:
        return None


async def run_practice_followup(
    question: dict,
    history_raw: str,
    model: Optional[str],
    answer_text: Optional[str],
    audio: Optional[UploadFile],
) -> dict:
    try:
        turns = json.loads(history_raw or "[]")
    except json.JSONDecodeError:
        raise HTTPException(400, "History must be valid JSON")
    if not isinstance(turns, list):
        raise HTTPException(400, "History must be a JSON array")

    cleaned_turns = [turn for turn in turns if isinstance(turn, dict)]

    if not answer_text and audio is None and not cleaned_turns:
        opening = await assessor.generate_followup_opening(
            question=question["question"],
            topic=question.get("topic") or "",
            category=question.get("category") or "",
            difficulty=question.get("difficulty") or "Medium",
            expected_keywords=question.get("expected_keywords") or "",
            model=model,
        )
        seed_turns = [
            {
                "round": 0,
                "interviewer_prompt": opening["assistant_text"],
                "candidate_answer": "",
                "understanding_score": 0,
                "coach_feedback": "",
                "deeper_explanation": "",
                "hint": "",
                "next_question": opening["first_question"],
                "what_they_now_understand": [],
                "remaining_gaps": opening["focus_areas"],
            }
        ]
        audio_b64 = await _synthesize_optional_audio(opening["assistant_text"])
        return {
            "round": 0,
            "complete": False,
            "transcript": "",
            "assistant_text": opening["assistant_text"],
            "audio_b64": audio_b64,
            "understanding_score": 0,
            "report": None,
            "turns": seed_turns,
        }

    if audio is not None:
        raw_audio = await audio.read()
        transcript, _ = await stt.transcribe(raw_audio)
    else:
        transcript = (answer_text or "").strip()

    if not transcript:
        raise HTTPException(400, "Provide either answer_text or audio")

    original_answer = next(
        (
            str(turn.get("candidate_answer", "")).strip()
            for turn in cleaned_turns
            if str(turn.get("candidate_answer", "")).strip()
        ),
        transcript,
    )
    round_number = len(cleaned_turns)

    review = await assessor.review_followup_answer(
        question=question["question"],
        original_answer=original_answer,
        latest_answer=transcript,
        turns=cleaned_turns,
        round_number=round_number,
        expected_keywords=question.get("expected_keywords") or "",
        model=model,
    )
    continue_loop = followup_should_continue(round_number, review["understanding_score"])
    assistant_text = followup_text(review, continue_loop)

    updated_turns = cleaned_turns + [
        {
            "round": round_number,
            "interviewer_prompt": (
                cleaned_turns[-1]["next_question"]
                if cleaned_turns and cleaned_turns[-1].get("next_question")
                else ""
            ),
            "candidate_answer": transcript,
            "understanding_score": review["understanding_score"],
            "coach_feedback": review["coach_feedback"],
            "deeper_explanation": review["deeper_explanation"],
            "hint": review["hint"],
            "next_question": review["next_question"],
            "what_they_now_understand": review["what_they_now_understand"],
            "remaining_gaps": review["remaining_gaps"],
        }
    ]

    report = None
    if not continue_loop:
        completed_turns = [
            turn for turn in updated_turns if str(turn.get("candidate_answer", "")).strip()
        ]
        report = await assessor.generate_followup_report(
            question=question["question"],
            original_answer=original_answer,
            initial_feedback="Practice follow-up mode",
            turns=completed_turns,
            expected_keywords=question.get("expected_keywords") or "",
            model=model,
        )
        report["turns"] = completed_turns
        report["rounds_completed"] = len(completed_turns)

    audio_b64 = await _synthesize_optional_audio(assistant_text)

    return {
        "round": round_number,
        "complete": not continue_loop,
        "transcript": transcript,
        "assistant_text": assistant_text,
        "audio_b64": audio_b64,
        "understanding_score": review["understanding_score"],
        "report": report,
        "turns": updated_turns,
    }
