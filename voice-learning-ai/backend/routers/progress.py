"""
Progress tracking — session history, topic mastery, score trends.
"""
import os

from fastapi import APIRouter, Body, HTTPException, Query

from config import settings
from services.assessor import analyze_session, faang_feedback
from services.progress_service import (
    delete_table_rows,
    fetch_dsa_topic_mastery,
    fetch_overall_stats,
    fetch_session_with_responses,
    fetch_sessions,
    fetch_table_rows,
    fetch_topic_mastery,
)

router = APIRouter(prefix="/progress", tags=["progress"])

DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", settings.database_path)
)


@router.get("/sessions")
async def list_sessions(limit: int = 20):
    return await fetch_sessions(DB_PATH, limit)


@router.get("/sessions/{session_id}")
async def get_session_detail(session_id: int):
    session, responses = await fetch_session_with_responses(
        session_id, DB_PATH, include_followup_reports=True
    )
    return {"session": session, "responses": responses}


@router.post("/sessions/{session_id}/analyze")
async def analyze_session_endpoint(
    session_id: int,
    model: str = Query(default=None),
):
    """Run a deep post-session AI analysis."""
    session, responses = await fetch_session_with_responses(
        session_id, DB_PATH, include_followup_reports=False
    )
    if not responses:
        raise HTTPException(400, "No responses found for this session")

    return await analyze_session(
        topic=session.get("topic", "General"),
        responses=responses,
        model=model or None,
    )


@router.post("/sessions/{session_id}/faang-feedback")
async def faang_feedback_endpoint(
    session_id: int,
    model: str = Query(default=None),
):
    """Generate a personalised FAANG hiring-manager readiness report using the LLM."""
    session, responses = await fetch_session_with_responses(
        session_id, DB_PATH, include_followup_reports=False
    )
    if not responses:
        raise HTTPException(400, "No responses found for this session")

    return await faang_feedback(
        topic=session.get("topic", "General"),
        responses=responses,
        model=model or None,
    )


@router.get("/mastery")
async def get_topic_mastery():
    """Interview mastery (the legacy `topic_mastery` read model)."""
    return await fetch_topic_mastery(DB_PATH)


@router.get("/dsa-mastery")
async def get_dsa_topic_mastery():
    """DSA coding mastery, sourced only from AI-reviewed code submissions."""
    return await fetch_dsa_topic_mastery(DB_PATH)


@router.get("/db/{table}")
async def browse_table(table: str, limit: int = 200):
    """Raw table browser — used by the in-app DB viewer."""
    return await fetch_table_rows(table, limit, DB_PATH)


@router.delete("/db/{table}/rows")
async def batch_delete_rows(table: str, ids: list[int] = Body(...)):
    """Delete multiple rows by ID from any allowed table."""
    return await delete_table_rows(table, ids, DB_PATH)


@router.get("/stats")
async def get_overall_stats():
    return await fetch_overall_stats(DB_PATH)
