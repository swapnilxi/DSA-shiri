"""Progress queries, session detail retrieval, mastery read models, and DB browser helpers."""
from __future__ import annotations

import json

import aiosqlite
from fastapi import HTTPException

ALLOWED_TABLES = {
    "sessions",
    "questions",
    "responses",
    "scores",
    "topic_mastery",
    "resumes",
    "session_questions",
    "response_followups",
}


async def fetch_sessions(db_path: str, limit: int = 20) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT * FROM sessions ORDER BY started_at DESC LIMIT ?", (limit,)
        ) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]


async def fetch_session_with_responses(
    session_id: int, db_path: str, include_followup_reports: bool = True
) -> tuple[dict, list[dict]]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row

        async with db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)) as cur:
            session_row = await cur.fetchone()
        if not session_row:
            raise HTTPException(404, "Session not found")
        session = dict(session_row)

        followup_col = ", rf.report_json AS followup_report" if include_followup_reports else ""
        followup_join = (
            "LEFT JOIN response_followups rf ON rf.response_id = r.id"
            if include_followup_reports
            else ""
        )
        duration_col = ", r.audio_duration" if include_followup_reports else ""

        async with db.execute(
            f"""SELECT r.id, q.topic, q.question, q.difficulty,
                       r.transcript{duration_col},
                       s.total, s.technical_correctness, s.depth_completeness,
                       s.communication_clarity, s.problem_solving, s.llm_feedback{followup_col}
                FROM responses r
                JOIN questions q ON q.id = r.question_id
                LEFT JOIN scores s ON s.response_id = r.id
                {followup_join}
                WHERE r.session_id = ?
                ORDER BY r.question_order""",
            (session_id,),
        ) as cur:
            responses = []
            for row in await cur.fetchall():
                item = dict(row)
                if include_followup_reports and item.get("followup_report"):
                    try:
                        item["followup_report"] = json.loads(item["followup_report"])
                    except json.JSONDecodeError:
                        item["followup_report"] = None
                responses.append(item)

    return session, responses


async def fetch_topic_mastery(db_path: str) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM topic_mastery ORDER BY avg_score DESC") as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]


async def fetch_dsa_topic_mastery(db_path: str) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT topic, avg_score, attempts, last_practiced "
            "FROM dsa_topic_mastery ORDER BY avg_score DESC"
        ) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]


async def fetch_table_rows(table: str, limit: int, db_path: str) -> dict:
    if table not in ALLOWED_TABLES:
        raise HTTPException(400, f"Unknown table '{table}'. Allowed: {ALLOWED_TABLES}")

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(f"SELECT * FROM {table} ORDER BY rowid DESC LIMIT ?", (limit,)) as cur:
            rows = [dict(r) for r in await cur.fetchall()]
            columns = [d[0] for d in cur.description] if cur.description else []
    return {"table": table, "columns": columns, "rows": rows, "count": len(rows)}


async def delete_table_rows(table: str, ids: list[int], db_path: str) -> dict:
    if table not in ALLOWED_TABLES:
        raise HTTPException(400, f"Unknown table '{table}'")
    if not ids:
        return {"deleted": 0}

    placeholders = ",".join("?" * len(ids))
    async with aiosqlite.connect(db_path) as db:
        if table == "sessions":
            await db.execute(
                f"DELETE FROM response_followups WHERE response_id IN "
                f"(SELECT id FROM responses WHERE session_id IN ({placeholders}))",
                ids,
            )
            await db.execute(
                f"DELETE FROM scores WHERE response_id IN "
                f"(SELECT id FROM responses WHERE session_id IN ({placeholders}))",
                ids,
            )
            await db.execute(
                f"DELETE FROM responses WHERE session_id IN ({placeholders})", ids
            )
            await db.execute(
                f"DELETE FROM session_questions WHERE session_id IN ({placeholders})", ids
            )
        elif table == "responses":
            await db.execute(
                f"DELETE FROM response_followups WHERE response_id IN ({placeholders})", ids
            )
            await db.execute(
                f"DELETE FROM scores WHERE response_id IN ({placeholders})", ids
            )
        await db.execute(f"DELETE FROM {table} WHERE id IN ({placeholders})", ids)
        await db.commit()
    return {"deleted": len(ids)}


async def fetch_overall_stats(db_path: str) -> dict:
    async with aiosqlite.connect(db_path) as db:
        async with db.execute("SELECT COUNT(*) FROM sessions WHERE status='completed'") as cur:
            (sessions_completed,) = await cur.fetchone()

        async with db.execute("SELECT COUNT(*) FROM responses") as cur:
            (total_answers,) = await cur.fetchone()

        async with db.execute("SELECT AVG(total) FROM scores") as cur:
            (avg_score,) = await cur.fetchone()

        async with db.execute(
            "SELECT topic, avg_score FROM topic_mastery ORDER BY avg_score DESC LIMIT 3"
        ) as cur:
            top_topics = [{"topic": r[0], "avg_score": r[1]} for r in await cur.fetchall()]

        async with db.execute(
            "SELECT topic, avg_score FROM topic_mastery ORDER BY avg_score ASC LIMIT 3"
        ) as cur:
            weak_topics = [{"topic": r[0], "avg_score": r[1]} for r in await cur.fetchall()]

    return {
        "sessions_completed": sessions_completed,
        "total_answers": total_answers,
        "avg_score": round(avg_score or 0, 1),
        "top_topics": top_topics,
        "weak_topics": weak_topics,
    }
