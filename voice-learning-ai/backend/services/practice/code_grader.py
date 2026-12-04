"""DSA Python code review, grading safety, XP rewards, and mastery updates."""
from __future__ import annotations

import asyncio
import json
from datetime import date, datetime
from typing import Any, Awaitable, Callable

import aiosqlite

from services.json_utils import safe_int, safe_json_list, safe_str, strip_fences

ALLOWED_EVAL_STATUSES = {"accepted", "needs_revision", "failed"}
CORRECTNESS_RANGE = (0, 100)
EFFICIENCY_RANGE = (0, 100)


def normalise_code_review(raw: object) -> tuple[dict[str, Any] | None, str | None]:
    """Validate an LLM code-review payload."""
    if not isinstance(raw, dict):
        return None, "LLM response was not a JSON object"

    status = raw.get("status")
    if status not in ALLOWED_EVAL_STATUSES:
        return None, f"LLM returned an invalid evaluation status: {status!r}"

    correctness = raw.get("correctness_score")
    efficiency = raw.get("efficiency_score")

    if correctness is None or efficiency is None:
        return None, "LLM evaluation was missing required score fields"

    try:
        correctness = float(correctness)
        efficiency = float(efficiency)
    except (TypeError, ValueError):
        return None, "LLM evaluation scores were not numeric"

    if not (CORRECTNESS_RANGE[0] <= correctness <= CORRECTNESS_RANGE[1]):
        return None, "LLM correctness_score was out of range"
    if not (EFFICIENCY_RANGE[0] <= efficiency <= EFFICIENCY_RANGE[1]):
        return None, "LLM efficiency_score was out of range"

    return raw, None


def build_ai_review(review: dict[str, Any], difficulty: str) -> dict[str, Any]:
    """Normalize a validated AI-reviewed payload without inventing scores or feedback."""
    return {
        "status": review.get("status", "needs_revision"),
        "correctness_score": int(review.get("correctness_score", 0)),
        "efficiency_score": int(review.get("efficiency_score", 0)),
        "time_complexity": str(review.get("time_complexity") or "unknown"),
        "space_complexity": str(review.get("space_complexity") or "unknown"),
        "feedback": str(review.get("feedback") or ""),
        "strengths": [str(s) for s in review.get("strengths") or []],
        "edge_cases": [str(s) for s in review.get("edge_cases") or []],
        "optimizations": [str(s) for s in review.get("optimizations") or []],
    }


def build_grading_failed_outcome(error_hint: str | None = None) -> dict[str, Any]:
    """Return an explicit unverified / grading-failed evaluation shape."""
    return {
        "status": "failed",
        "correctness_score": None,
        "efficiency_score": None,
        "time_complexity": None,
        "space_complexity": None,
        "feedback": "",
        "strengths": [],
        "edge_cases": [],
        "optimizations": [],
        "grading_error": error_hint or "Solution could not be evaluated",
    }


def xp_for_review(review: dict[str, Any], difficulty: str, hints_used: int) -> int:
    """Compute XP only for genuinely accepted AI-reviewed solutions."""
    if review.get("status") != "accepted":
        return 0

    base_xp = 80
    if difficulty == "Hard":
        base_xp += 40
    elif difficulty == "Medium":
        base_xp += 20

    return max(0, base_xp - (hints_used * 5))


def next_review_days_for_status(status: str) -> int:
    return 3 if status == "accepted" else 1


def is_inconsistent_accepted_review(review: dict[str, Any]) -> bool:
    """Return True when an accepted review has implausibly weak scores."""
    if review.get("status") != "accepted":
        return False
    try:
        correctness = float(review.get("correctness_score"))
        efficiency = float(review.get("efficiency_score"))
    except (TypeError, ValueError):
        return True
    return correctness < 40 or efficiency < 40


def _build_code_review_prompt(question: dict, code: str, topic: str, difficulty: str) -> str:
    return f"""You are a staff engineer and rigorous FAANG algorithmic code reviewer.
Review this candidate's Python solution to the problem below:

Problem: {question['question']}
Topic: {topic}, Difficulty: {difficulty}

Candidate's Python Code:
```python
{code}
```

Perform an insightful, non-generic review.
Return ONLY valid JSON matching this exact structure:
{{
  "status": "<'accepted' if logic solves problem properly else 'needs_revision'>",
  "correctness_score": <integer 0-100>,
  "efficiency_score": <integer 0-100>,
  "time_complexity": "<e.g. O(N log N)>",
  "space_complexity": "<e.g. O(N) or O(1)>",
  "feedback": "<2-3 sentence honest, direct summary addressed to 'you'>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "edge_cases": ["<edge case analyzed or missed>"],
  "optimizations": ["<concrete optimization recommendation or next refinement>"]
}}"""


async def _award_solve_xp(
    db: aiosqlite.Connection,
    question_id: int,
    submission_id: int,
    xp_earned: int,
) -> tuple[int, int | None, int | None, int | None]:
    try:
        await db.execute(
            "INSERT INTO solved_question_rewards (question_id, submission_id) VALUES (?, ?)",
            (question_id, submission_id),
        )
    except aiosqlite.IntegrityError:
        return 0, None, None, None

    await db.execute(
        "UPDATE dsa_submissions SET solve_awarded = 1 WHERE id = ?",
        (submission_id,),
    )

    async with db.execute("SELECT * FROM user_learning_profile WHERE id = 1") as cur:
        profile = await cur.fetchone()

    today_str = date.today().isoformat()
    if not profile:
        new_total_xp = xp_earned
        new_level = 1 + (new_total_xp // 250)
        await db.execute(
            """INSERT INTO user_learning_profile (id, total_xp, level, streak_days, last_active_date, quest_date)
               VALUES (1, ?, ?, 1, ?, ?)""",
            (new_total_xp, new_level, today_str, today_str),
        )
        return 1, new_total_xp, new_level, 1

    p_dict = dict(profile)
    new_total_xp = p_dict["total_xp"] + xp_earned
    new_level = 1 + (new_total_xp // 250)
    streak = p_dict.get("streak_days") or 1
    last_date_str = p_dict.get("last_active_date")
    if last_date_str:
        try:
            last_date = datetime.fromisoformat(last_date_str).date()
            delta = (date.today() - last_date).days
            if delta == 1:
                streak += 1
            elif delta > 1:
                streak = 1
        except Exception:
            pass

    await db.execute(
        """UPDATE user_learning_profile
           SET total_xp = ?, level = ?, streak_days = ?, last_active_date = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = 1""",
        (new_total_xp, new_level, streak, today_str),
    )
    return 1, new_total_xp, new_level, streak


async def _update_dsa_topic_mastery(
    db: aiosqlite.Connection,
    topic: str,
    evaluation: dict[str, Any],
) -> None:
    async with db.execute("SELECT * FROM dsa_topic_mastery WHERE topic = ?", (topic,)) as cur:
        mastery_row = await cur.fetchone()

    correctness = safe_int(evaluation.get("correctness_score"), 0)
    efficiency = safe_int(evaluation.get("efficiency_score"), 0)
    submission_score = (correctness + efficiency) / 2.0

    if mastery_row:
        m = dict(mastery_row)
        att = m["attempts"] + 1
        new_avg = round(((m["avg_score"] * m["attempts"]) + submission_score) / att, 1)
        await db.execute(
            "UPDATE dsa_topic_mastery SET avg_score = ?, attempts = ?, last_practiced = CURRENT_TIMESTAMP WHERE topic = ?",
            (new_avg, att, topic),
        )
    else:
        await db.execute(
            "INSERT INTO dsa_topic_mastery (topic, avg_score, attempts, last_practiced) VALUES (?, ?, 1, CURRENT_TIMESTAMP)",
            (topic, round(submission_score, 1)),
        )


async def evaluate_and_record_code_submission(
    *,
    question: dict,
    question_id: int,
    code: str,
    language: str,
    hints_used: int,
    model: str | None,
    db_path: str,
    llm_chat: Callable[..., Awaitable[str]],
) -> dict[str, Any]:
    topic = question.get("topic") or "Algorithms"
    difficulty = question.get("difficulty") or "Medium"
    prompt = _build_code_review_prompt(question, code, topic, difficulty)

    evaluation: dict[str, Any]
    verified = False
    verification: str | None = None

    try:
        raw = await llm_chat([{"role": "user", "content": prompt}], model=model)
        parsed, parse_error = normalise_code_review(json.loads(strip_fences(raw)))
        if parsed is None:
            evaluation = build_grading_failed_outcome(parse_error)
        elif is_inconsistent_accepted_review(parsed):
            evaluation = build_grading_failed_outcome(
                "The evaluation was internally inconsistent and could not be used."
            )
        else:
            evaluation = build_ai_review(parsed, difficulty)
            verified = True
            verification = "ai_reviewed"
    except asyncio.TimeoutError:
        evaluation = build_grading_failed_outcome(
            "The grading service timed out. Please retry."
        )
    except Exception as exc:
        hint = str(exc) or None if isinstance(exc, ValueError) else None
        evaluation = build_grading_failed_outcome(
            f"The solution could not be evaluated: {hint or 'the grading service is unavailable'}. Please retry."
        )

    status = evaluation.get("status")
    xp_earned = xp_for_review(evaluation, difficulty, hints_used)
    review_days = next_review_days_for_status(status)
    eligible_for_solve = verified and status == "accepted" and xp_earned > 0

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            """INSERT INTO dsa_submissions (
                question_id, code, language, status, efficiency_score, correctness_score,
                xp_earned, feedback, time_complexity, space_complexity,
                strengths_json, edge_cases_json, optimizations_json,
                next_review_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ? || ' days'))""",
            (
                question_id,
                code,
                language or "python",
                status,
                safe_int(evaluation.get("efficiency_score")),
                safe_int(evaluation.get("correctness_score")),
                xp_earned,
                safe_str(evaluation.get("feedback")),
                safe_str(evaluation.get("time_complexity")),
                safe_str(evaluation.get("space_complexity")),
                safe_json_list(evaluation.get("strengths")),
                safe_json_list(evaluation.get("edge_cases")),
                safe_json_list(evaluation.get("optimizations")),
                str(review_days),
            ),
        )
        submission_id = cur.lastrowid

        solve_awarded = 0
        new_total_xp = None
        new_level = None
        streak = None

        if eligible_for_solve:
            solve_awarded, new_total_xp, new_level, streak = await _award_solve_xp(
                db, question_id, submission_id, xp_earned
            )

        if status == "accepted":
            await _update_dsa_topic_mastery(db, topic, evaluation)

        await db.commit()

    return {
        "submission_id": submission_id,
        "evaluation": evaluation,
        "xp_earned": xp_earned,
        "new_total_xp": new_total_xp,
        "level": new_level,
        "streak_days": streak,
        "next_review_days": review_days,
        "topic": topic,
        "verified": verified,
        "verification": verification,
        "message": evaluation.get("grading_error")
        or (
            "Solution submitted and AI-reviewed."
            if verified
            else "Solution submitted. It needs revision."
        ),
        "solve_awarded": solve_awarded,
    }


async def fetch_question_submissions(question_id: int, db_path: str) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT s.*,
                      CASE WHEN sqr.id IS NOT NULL THEN 1 ELSE 0 END AS question_solved
               FROM dsa_submissions s
               LEFT JOIN solved_question_rewards sqr
                 ON sqr.question_id = s.question_id
               WHERE s.question_id = ?
               ORDER BY s.submitted_at DESC, s.id DESC LIMIT 10""",
            (question_id,),
        ) as cur:
            rows = await cur.fetchall()
            submissions = []
            for row in rows:
                item = dict(row)
                item["strengths"] = json.loads(item.get("strengths_json") or "[]")
                item["edge_cases"] = json.loads(item.get("edge_cases_json") or "[]")
                item["optimizations"] = json.loads(item.get("optimizations_json") or "[]")
                item["solve_awarded"] = bool(item.get("solve_awarded"))
                item["question_solved"] = bool(item.get("question_solved"))
                submissions.append(item)
    return submissions
