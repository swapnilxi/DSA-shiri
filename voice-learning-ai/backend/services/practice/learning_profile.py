"""Learning profile state, spaced repetition queue, daily quest, and topic progress."""
from __future__ import annotations

import json
from datetime import date, datetime

import aiosqlite


async def _pick_daily_quest(db: aiosqlite.Connection, due_revisions: list[dict]) -> dict | None:
    if due_revisions:
        async with db.execute(
            "SELECT * FROM questions WHERE id = ?",
            (due_revisions[0]["question_id"],),
        ) as cur:
            q_row = await cur.fetchone()
            if q_row:
                return dict(q_row)

    async with db.execute("SELECT topic FROM dsa_topic_mastery ORDER BY avg_score ASC LIMIT 3") as cur:
        weak_topics = [r["topic"] for r in await cur.fetchall()]

    if not weak_topics:
        async with db.execute("SELECT topic FROM topic_mastery ORDER BY avg_score ASC LIMIT 3") as cur:
            weak_topics = [r["topic"] for r in await cur.fetchall()]

    if weak_topics:
        placeholders = ",".join("?" * len(weak_topics))
        async with db.execute(
            f"""SELECT q.* FROM questions q
               WHERE q.topic IN ({placeholders})
                 AND q.id NOT IN (
                   SELECT DISTINCT question_id FROM dsa_submissions WHERE status='accepted'
                 )
               ORDER BY RANDOM() LIMIT 1""",
            weak_topics,
        ) as cur:
            q_row = await cur.fetchone()
            if q_row:
                return dict(q_row)

    async with db.execute(
        """SELECT * FROM questions
           WHERE id NOT IN (
             SELECT DISTINCT question_id FROM dsa_submissions WHERE status='accepted'
           )
           ORDER BY RANDOM() LIMIT 1"""
    ) as cur:
        q_row = await cur.fetchone()
        if q_row:
            return dict(q_row)

    async with db.execute("SELECT * FROM questions ORDER BY RANDOM() LIMIT 1") as cur:
        q_row = await cur.fetchone()
        return dict(q_row) if q_row else None


def _compose_nova_message(row: aiosqlite.Row | None, streak_days: int) -> str:
    days_away = 0
    if row and row["last_active_date"]:
        try:
            last_dt = datetime.fromisoformat(row["last_active_date"]).date()
            days_away = (date.today() - last_dt).days
        except Exception:
            pass

    if days_away > 1:
        return "Welcome back! Rest days are essential for synaptic consolidation. Let's tackle today's quest with a fresh mind."
    if streak_days >= 3:
        return f"Incredible consistency! {streak_days} days in rhythm. Your algorithmic intuition is noticeably sharpening."
    return "Focus on clean explanations and steady problem decomposition today. You're building lasting mastery."


async def fetch_learning_state(db_path: str) -> dict:
    today_str = date.today().isoformat()

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row

        async with db.execute("SELECT * FROM user_learning_profile WHERE id = 1") as cur:
            row = await cur.fetchone()

        if not row:
            profile = {
                "total_xp": 0,
                "level": 1,
                "streak_days": 1,
                "last_active_date": today_str,
                "achievements": [],
            }
        else:
            profile = dict(row)
            try:
                profile["achievements"] = json.loads(profile.get("achievements_json") or "[]")
            except Exception:
                profile["achievements"] = []

        async with db.execute("SELECT COUNT(*) FROM solved_question_rewards") as cur:
            (solved_count,) = await cur.fetchone()
        profile["solved_count"] = solved_count or 0

        async with db.execute(
            """SELECT s.id, s.question_id, q.question, q.topic, q.difficulty, s.submitted_at, s.next_review_at
               FROM dsa_submissions s
               JOIN questions q ON q.id = s.question_id
               WHERE s.next_review_at <= datetime('now')
               ORDER BY s.next_review_at ASC LIMIT 5"""
        ) as cur:
            due_revisions = [dict(r) for r in await cur.fetchall()]
        profile["due_revisions"] = due_revisions

        profile["daily_quest"] = await _pick_daily_quest(db, due_revisions)
        profile["nova_message"] = _compose_nova_message(row, profile["streak_days"])

    return profile


async def fetch_topic_progress(db_path: str) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """
            SELECT q.topic AS topic,
                   COUNT(*) AS total,
                   COUNT(r.question_id) AS solved
            FROM questions q
            LEFT JOIN solved_question_rewards r ON r.question_id = q.id
            WHERE TRIM(q.topic) <> ''
            GROUP BY q.topic
            ORDER BY total DESC, q.topic ASC
            """
        ) as cur:
            return [dict(row) for row in await cur.fetchall()]
