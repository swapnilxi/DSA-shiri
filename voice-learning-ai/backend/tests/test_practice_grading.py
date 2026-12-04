"""Regression tests for Phases 2.2.1 / 2.2.2 / 2.2.3 on the DSA submission path.

Phase 2.2.1 — grading safety: a provider failure, malformed output or invalid
evaluation must never be turned into an "accepted" result, and must never award
XP or mastery.

Phase 2.2.2 — XP integrity: the solve reward is granted at most once per
question. Repeat submissions are recorded as attempts but award no further XP,
and must not advance level or streak.

Phase 2.2.3 — mastery separation: DSA coding submissions write only
``dsa_topic_mastery``; interview scoring writes only the legacy
``topic_mastery`` table.

All tests run against an ephemeral database created by the ``db_path`` fixture
in ``conftest.py``; the production learning database is never opened.
"""
from __future__ import annotations

import json
from typing import Any

import aiosqlite
import pytest

ACCEPTED_REVIEW = {
    "status": "accepted",
    "correctness_score": 88,
    "efficiency_score": 85,
    "time_complexity": "O(N)",
    "space_complexity": "O(1)",
    "feedback": "Clean solution.",
    "strengths": ["readable"],
    "edge_cases": ["empty input"],
    "optimizations": ["early exit"],
}

NEEDS_REVISION_REVIEW = {
    "status": "needs_revision",
    "correctness_score": 55,
    "efficiency_score": 60,
    "time_complexity": "O(N^2)",
    "space_complexity": "O(N)",
    "feedback": "Needs revision.",
    "strengths": [],
    "edge_cases": [],
    "optimizations": [],
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _body(code: str = "def f(x):\n    return x", **kwargs) -> Any:
    from routers.practice import CodeSubmitRequest

    return CodeSubmitRequest(code=code, **kwargs)


async def _submit(question_id: int = 1, code: str = "def f(x):\n    return x", **kwargs):
    from routers.practice import submit_python_code

    return await submit_python_code(question_id, _body(code, **kwargs))


async def _read_profile(path: str) -> dict[str, Any]:
    async with aiosqlite.connect(path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT id, total_xp, level, streak_days, last_active_date "
            "FROM user_learning_profile WHERE id = 1"
        ) as cur:
            row = await cur.fetchone()
    return dict(row) if row else {}


async def _read_mastery(path: str, table: str, topic: str = "Algorithms") -> dict[str, Any]:
    async with aiosqlite.connect(path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            f"SELECT topic, avg_score, attempts, last_practiced FROM {table} WHERE topic = ?",
            (topic,),
        ) as cur:
            row = await cur.fetchone()
    return dict(row) if row else {}


async def _count(path: str, sql: str, params: tuple = ()) -> int:
    async with aiosqlite.connect(path) as db:
        async with db.execute(sql, params) as cur:
            row = await cur.fetchone()
    return int(row[0] or 0) if row else 0


async def _record_interview_score(path: str, topic: str, total: float) -> None:
    """Exercise the real interview mastery write path."""
    from routers.interview import _save_response_and_score

    class _Score:
        technical_correctness = total * 0.4
        depth_completeness = total * 0.25
        communication_clarity = total * 0.2
        problem_solving = total * 0.15
        llm_feedback = "Interview feedback."
        follow_up_asked = ""

        def __init__(self, value: float) -> None:
            self.total = value

    async with aiosqlite.connect(path) as db:
        cur = await db.execute(
            "INSERT INTO sessions (title, topic, status) VALUES (?, ?, 'active')",
            ("test session", topic),
        )
        session_id = cur.lastrowid
        await db.commit()

    async with aiosqlite.connect(path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM questions WHERE id = 1") as cur:
            question = dict(await cur.fetchone())

    question["topic"] = topic
    await _save_response_and_score(
        session_id=session_id,
        question=question,
        question_index=0,
        transcript="An answer.",
        duration=42.0,
        score=_Score(total),
    )


# ---------------------------------------------------------------------------
# Phase 2.2.1 — grading safety
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_provider_failure_is_unverified_and_awards_nothing(db_path, chat_stub):
    chat_stub.append(RuntimeError("Ollama not reachable"))

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False
    assert response["xp_earned"] == 0
    assert response["evaluation"]["correctness_score"] is None
    assert response["evaluation"]["efficiency_score"] is None
    assert "could not be evaluated" in response["message"].lower()


@pytest.mark.asyncio
async def test_timeout_is_unverified(db_path, chat_stub):
    import asyncio

    chat_stub.append(asyncio.TimeoutError())

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False
    assert response["xp_earned"] == 0


@pytest.mark.asyncio
async def test_missing_api_key_is_unverified(db_path, chat_stub):
    chat_stub.append(ValueError("DeepSeek API key is not configured"))

    response = await _submit(model="deepseek-chat")

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False
    assert response["xp_earned"] == 0


@pytest.mark.asyncio
async def test_invalid_json_is_unverified(db_path, chat_stub):
    chat_stub.append("not json at all")

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False
    assert response["xp_earned"] == 0


@pytest.mark.asyncio
async def test_missing_scores_are_unverified(db_path, chat_stub):
    chat_stub.append(json.dumps({"status": "accepted"}))

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False


@pytest.mark.asyncio
async def test_invalid_status_is_unverified(db_path, chat_stub):
    chat_stub.append(json.dumps({"status": "approved", "correctness_score": 90, "efficiency_score": 90}))

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False


@pytest.mark.asyncio
async def test_out_of_range_scores_are_unverified(db_path, chat_stub):
    chat_stub.append(json.dumps({"status": "accepted", "correctness_score": 120, "efficiency_score": 90}))

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False


@pytest.mark.asyncio
async def test_inconsistent_accepted_review_is_unverified(db_path, chat_stub):
    chat_stub.append(json.dumps({"status": "accepted", "correctness_score": 10, "efficiency_score": 10}))

    response = await _submit()

    assert response["evaluation"]["status"] == "failed"
    assert response["verified"] is False
    assert response["xp_earned"] == 0


@pytest.mark.asyncio
async def test_valid_ai_review_is_accepted(db_path, chat_stub):
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))

    response = await _submit()

    assert response["evaluation"]["status"] == "accepted"
    assert response["verified"] is True
    assert response["verification"] == "ai_reviewed"
    assert response["xp_earned"] > 0


@pytest.mark.asyncio
async def test_needs_revision_awards_no_solve_xp(db_path, chat_stub):
    chat_stub.append(json.dumps(NEEDS_REVISION_REVIEW))

    response = await _submit()

    assert response["evaluation"]["status"] == "needs_revision"
    assert response["verified"] is True
    assert response["xp_earned"] == 0
    assert response["solve_awarded"] == 0


# ---------------------------------------------------------------------------
# Phase 2.2.2 — XP integrity / duplicate reward protection
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_first_accepted_submission_awards_xp_once(db_path, chat_stub):
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    before = await _read_profile(db_path)

    response = await _submit()

    after = await _read_profile(db_path)
    assert response["solve_awarded"] == 1
    assert response["xp_earned"] == 100  # base 80 + Medium 20
    assert after["total_xp"] == before["total_xp"] + 100
    assert after["level"] == 1 + (after["total_xp"] // 250)


@pytest.mark.asyncio
async def test_second_accepted_submission_awards_no_further_xp(db_path, chat_stub):
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    first = await _submit()
    after_first = await _read_profile(db_path)

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    second = await _submit()
    after_second = await _read_profile(db_path)

    assert first["solve_awarded"] == 1
    assert second["solve_awarded"] == 0
    assert after_second["total_xp"] == after_first["total_xp"]
    assert after_second["level"] == after_first["level"]
    assert after_second["streak_days"] == after_first["streak_days"]

    # Both submissions were still recorded as attempts.
    assert await _count(db_path, "SELECT COUNT(*) FROM dsa_submissions") == 2
    # Exactly one solve reward exists for the question.
    assert await _count(db_path, "SELECT COUNT(*) FROM solved_question_rewards") == 1


@pytest.mark.asyncio
async def test_rejected_submission_records_attempt_without_xp(db_path, chat_stub):
    chat_stub.append(json.dumps(NEEDS_REVISION_REVIEW))
    before = await _read_profile(db_path)

    response = await _submit()

    after = await _read_profile(db_path)
    assert after["total_xp"] == before["total_xp"]
    assert await _count(db_path, "SELECT COUNT(*) FROM dsa_submissions") == 1
    assert await _count(db_path, "SELECT COUNT(*) FROM solved_question_rewards") == 0
    assert response["solve_awarded"] == 0


@pytest.mark.asyncio
async def test_concurrent_submissions_grant_one_reward(db_path, chat_stub):
    import asyncio

    chat_stub.extend([json.dumps(ACCEPTED_REVIEW), json.dumps(ACCEPTED_REVIEW)])

    first, second = await asyncio.gather(_submit(), _submit())

    assert first["solve_awarded"] + second["solve_awarded"] == 1
    assert await _count(db_path, "SELECT COUNT(*) FROM solved_question_rewards") == 1
    assert await _count(db_path, "SELECT COUNT(*) FROM dsa_submissions") == 2

    profile = await _read_profile(db_path)
    assert profile["total_xp"] == 100


@pytest.mark.asyncio
async def test_grading_failure_awards_no_xp_and_no_attempt_reward(db_path, chat_stub):
    chat_stub.append(RuntimeError("provider down"))
    before = await _read_profile(db_path)

    response = await _submit()

    after = await _read_profile(db_path)
    assert after["total_xp"] == before["total_xp"]
    assert after["level"] == before["level"]
    assert after["streak_days"] == before["streak_days"]
    assert response["xp_earned"] == 0
    assert await _count(db_path, "SELECT COUNT(*) FROM solved_question_rewards") == 0


@pytest.mark.asyncio
async def test_repeat_submission_does_not_create_duplicate_solve_reward_row(db_path, chat_stub):
    for _ in range(3):
        chat_stub.append(json.dumps(ACCEPTED_REVIEW))
        await _submit()

    assert await _count(db_path, "SELECT COUNT(*) FROM solved_question_rewards") == 1
    profile = await _read_profile(db_path)
    assert profile["total_xp"] == 100


@pytest.mark.asyncio
async def test_existing_rows_are_preserved_across_submissions(db_path, chat_stub):
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            "INSERT INTO dsa_submissions (question_id, code, status, xp_earned) "
            "VALUES (1, 'legacy code', 'accepted', 115)"
        )
        await db.commit()
    before = await _count(db_path, "SELECT COUNT(*) FROM dsa_submissions")

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()

    after = await _count(db_path, "SELECT COUNT(*) FROM dsa_submissions")
    assert after == before + 1
    # The pre-existing legacy row is untouched.
    async with aiosqlite.connect(db_path) as db:
        async with db.execute(
            "SELECT code, status, xp_earned FROM dsa_submissions WHERE code = 'legacy code'"
        ) as cur:
            row = await cur.fetchone()
    assert tuple(row) == ("legacy code", "accepted", 115)


# ---------------------------------------------------------------------------
# Phase 2.2.3 — mastery separation
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_dsa_submission_updates_only_dsa_mastery(db_path, chat_stub):
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))

    await _submit()

    dsa = await _read_mastery(db_path, "dsa_topic_mastery")
    interview = await _read_mastery(db_path, "topic_mastery")

    assert dsa != {}, "DSA submission should create a dsa_topic_mastery row"
    assert dsa["attempts"] == 1
    assert dsa["avg_score"] == pytest.approx((88 + 85) / 2, abs=0.1)
    assert interview == {}, "DSA submission must not touch interview mastery"


@pytest.mark.asyncio
async def test_interview_scoring_updates_only_interview_mastery(db_path):
    await _record_interview_score(db_path, "Algorithms", 80.0)

    interview = await _read_mastery(db_path, "topic_mastery")
    dsa = await _read_mastery(db_path, "dsa_topic_mastery")

    assert interview != {}, "Interview scoring should create a topic_mastery row"
    assert interview["attempts"] == 1
    assert interview["avg_score"] == pytest.approx(80.0, abs=0.1)
    assert dsa == {}, "Interview scoring must not touch DSA mastery"


@pytest.mark.asyncio
async def test_dsa_and_interview_mastery_do_not_contaminate_each_other(db_path, chat_stub):
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()

    await _record_interview_score(db_path, "Algorithms", 40.0)

    dsa = await _read_mastery(db_path, "dsa_topic_mastery")
    interview = await _read_mastery(db_path, "topic_mastery")

    assert dsa["attempts"] == 1
    assert dsa["avg_score"] == pytest.approx((88 + 85) / 2, abs=0.1)
    assert interview["attempts"] == 1
    assert interview["avg_score"] == pytest.approx(40.0, abs=0.1)


@pytest.mark.asyncio
async def test_failed_grading_does_not_improve_dsa_mastery(db_path, chat_stub):
    chat_stub.append(RuntimeError("provider down"))

    await _submit()

    assert await _read_mastery(db_path, "dsa_topic_mastery") == {}
    assert await _read_mastery(db_path, "topic_mastery") == {}


@pytest.mark.asyncio
async def test_needs_revision_does_not_improve_dsa_mastery(db_path, chat_stub):
    chat_stub.append(json.dumps(NEEDS_REVISION_REVIEW))

    await _submit()

    assert await _read_mastery(db_path, "dsa_topic_mastery") == {}


@pytest.mark.asyncio
async def test_historical_interview_mastery_is_not_rewritten(db_path, chat_stub):
    """A pre-existing mixed/legacy topic_mastery row must stay exactly as it was."""
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            "INSERT INTO topic_mastery (topic, avg_score, attempts, last_practiced) "
            "VALUES ('Algorithms', 17.25, 4, '2026-06-28 18:18:07')"
        )
        await db.commit()

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()

    legacy = await _read_mastery(db_path, "topic_mastery")
    assert legacy["avg_score"] == pytest.approx(17.25)
    assert legacy["attempts"] == 4
    assert legacy["last_practiced"] == "2026-06-28 18:18:07"

    dsa = await _read_mastery(db_path, "dsa_topic_mastery")
    assert dsa["attempts"] == 1


@pytest.mark.asyncio
async def test_learning_state_solved_count_uses_reward_locks(db_path, chat_stub):
    from routers.practice import get_learning_state

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()

    state = await get_learning_state()

    assert state["solved_count"] == 1
    assert state["total_xp"] == 100


@pytest.mark.asyncio
async def test_dsa_mastery_endpoint_separates_the_two_streams(db_path, chat_stub):
    from routers.progress import get_dsa_topic_mastery, get_topic_mastery

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()
    await _record_interview_score(db_path, "System Design", 70.0)

    dsa_rows = await get_dsa_topic_mastery()
    interview_rows = await get_topic_mastery()

    assert [row["topic"] for row in dsa_rows] == ["Algorithms"]
    assert [row["topic"] for row in interview_rows] == ["System Design"]


@pytest.mark.asyncio
async def test_daily_quest_prefers_dsa_mastery_over_interview_mastery(db_path):
    """The DSA quest must target the weak *DSA* topic, not the weak interview topic."""
    from routers.practice import get_learning_state

    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            "INSERT INTO questions (id, topic, question, difficulty) "
            "VALUES (2, 'System Design', 'Design a queue', 'Medium')"
        )
        # Weak DSA topic is Algorithms; weak interview topic is System Design.
        await db.execute(
            "INSERT INTO dsa_topic_mastery (topic, avg_score, attempts) VALUES ('Algorithms', 30.0, 1)"
        )
        await db.execute(
            "INSERT INTO topic_mastery (topic, avg_score, attempts) VALUES ('System Design', 10.0, 1)"
        )
        await db.commit()

    state = await get_learning_state()

    assert state["daily_quest"] is not None
    assert state["daily_quest"]["topic"] == "Algorithms"


@pytest.mark.asyncio
async def test_submission_history_exposes_solve_awarded(db_path, chat_stub):
    from routers.practice import get_question_submissions

    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()
    chat_stub.append(json.dumps(ACCEPTED_REVIEW))
    await _submit()

    history = await get_question_submissions(1)

    assert len(history) == 2
    awarded = [row["solve_awarded"] for row in history]
    # Exactly one attempt earned the solve reward.
    assert awarded.count(True) == 1
    assert awarded.count(False) == 1
    assert all(isinstance(value, bool) for value in awarded)
    # The question-level fact is true for every attempt on a solved question.
    assert all(row["question_solved"] is True for row in history)
