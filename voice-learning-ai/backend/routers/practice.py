"""
Interactive practice endpoints — fetch a single question and generate AI-powered study content.
"""
import os
from typing import Optional

import aiosqlite
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from config import settings
from services.llm import chat as _llm_chat
from services.practice import (
    analyse_recorded_answer,
    build_ai_review as _build_ai_review,
    build_grading_failed_outcome as _build_grading_failed_outcome,
    evaluate_and_record_code_submission,
    fetch_learning_state,
    fetch_question_submissions,
    fetch_topic_progress,
    followup_should_continue as _followup_should_continue,
    followup_text as _followup_text,
    generate_study_section,
    is_inconsistent_accepted_review as _is_inconsistent_accepted_review,
    next_review_days_for_status as _next_review_days_for_status,
    normalise_code_review as _normalise_code_review,
    run_practice_followup,
    run_tutor_chat,
    xp_for_review as _xp_for_review,
)

router = APIRouter(prefix="/practice", tags=["practice"])
DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", settings.database_path)
)


class GenerateRequest(BaseModel):
    type: str  # hints | concepts | approach | sample_answer | followups | quiz | deep_dive
    model: Optional[str] = None


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []
    model: Optional[str] = None


class AnalyseAnswerRequest(BaseModel):
    transcript: str
    scores: dict = {}
    model: Optional[str] = None


class CodeSubmitRequest(BaseModel):
    code: str
    language: Optional[str] = "python"
    hints_used: Optional[int] = 0
    model: Optional[str] = None


async def _get_question(question_id: int) -> dict:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM questions WHERE id = ?", (question_id,)) as cur:
            row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Question not found")
    return dict(row)


@router.get("/{question_id}")
async def get_question(question_id: int):
    return await _get_question(question_id)


@router.post("/{question_id}/generate")
async def generate_practice_content(question_id: int, body: GenerateRequest):
    q = await _get_question(question_id)
    return await generate_study_section(q, body.type, body.model, llm_chat=_llm_chat)


@router.post("/{question_id}/chat")
async def practice_chat(question_id: int, body: ChatRequest):
    q = await _get_question(question_id)
    return await run_tutor_chat(
        q, body.message, body.history, body.model, llm_chat=_llm_chat
    )


@router.post("/{question_id}/followup")
async def practice_followup(
    question_id: int,
    history: str = Form(default="[]"),
    model: Optional[str] = Form(default=None),
    answer_text: Optional[str] = Form(default=None),
    audio: Optional[UploadFile] = File(default=None),
):
    q = await _get_question(question_id)
    return await run_practice_followup(q, history, model, answer_text, audio)


@router.post("/{question_id}/analyse-answer")
async def analyse_answer(question_id: int, body: AnalyseAnswerRequest):
    """Deep-analyse a student's recorded answer and return a teaching breakdown."""
    q = await _get_question(question_id)
    return await analyse_recorded_answer(
        q, body.transcript, body.scores, body.model, llm_chat=_llm_chat
    )


@router.post("/{question_id}/submit-code")
async def submit_python_code(question_id: int, body: CodeSubmitRequest):
    """Evaluate Python code submitted by the candidate and update XP / spaced repetition."""
    q = await _get_question(question_id)
    return await evaluate_and_record_code_submission(
        question=q,
        question_id=question_id,
        code=body.code,
        language=body.language or "python",
        hints_used=body.hints_used or 0,
        model=body.model,
        db_path=DB_PATH,
        llm_chat=_llm_chat,
    )


@router.get("/{question_id}/submissions")
async def get_question_submissions(question_id: int):
    """Retrieve previous code attempts and review history for spaced repetition."""
    return await fetch_question_submissions(question_id, DB_PATH)


@router.get("/user/learning-state")
async def get_learning_state():
    """Return XP, level, streak, daily quest, due revisions, and Nova encouragement."""
    return await fetch_learning_state(DB_PATH)


@router.get("/user/topic-progress")
async def get_topic_progress():
    """Return per-topic totals and solved counts for the question bank."""
    return await fetch_topic_progress(DB_PATH)
