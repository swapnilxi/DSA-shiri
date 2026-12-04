"""Interview session DB operations, opening prebuild, and WebSocket audio/message helpers."""
from __future__ import annotations

import asyncio
import json
from datetime import datetime

import aiosqlite
from fastapi import HTTPException, WebSocket, WebSocketDisconnect

from config import settings
from services import assessor, tts

MAX_FOLLOWUP_ROUNDS = 30


class SessionEnded(Exception):
    """Raised inside the loop to unwind immediately when the user hangs up."""


async def prebuild_opening(
    topic: str, question: str, model: str | None
) -> tuple[str, bytes | None]:
    try:
        spoken_text = await assessor.generate_opening(topic, question, model=model)
    except Exception:
        spoken_text = f"Welcome! Let's get started. Here is your first question: {question}"
    try:
        audio = await tts.speak(spoken_text)
    except Exception:
        audio = None
    return spoken_text, audio


async def create_session(
    *,
    topic: str,
    company: str | None,
    model_used: str | None,
    title: str | None,
    follow_up_mode: bool,
    db_path: str,
) -> tuple[int, list[dict]]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row

        sql = "SELECT * FROM questions WHERE 1=1"
        params: list = []
        if topic and topic != "random":
            sql += " AND topic LIKE ?"
            params.append(f"%{topic}%")
        if company and company != "all":
            sql += (
                " AND (',' || REPLACE(LOWER(company), ' ', '') || ',') "
                "LIKE ('%,' || REPLACE(LOWER(?), ' ', '') || ',%')"
            )
            params.append(company)
        sql += " ORDER BY RANDOM() LIMIT ?"
        params.append(settings.max_questions_per_session)

        async with db.execute(sql, params) as cur:
            questions = [dict(r) for r in await cur.fetchall()]

        if not questions:
            filters = [f"topic '{topic}'"]
            if company and company != "all":
                filters.append(f"company '{company}'")
            raise HTTPException(404, f"No questions found for {' and '.join(filters)}")

        cur = await db.execute(
            "INSERT INTO sessions (title, topic, model_used, follow_up_mode, status) VALUES (?, ?, ?, ?, 'active')",
            (
                title
                or f"{company or 'All companies'} · {topic} — {datetime.now().strftime('%b %d %H:%M')}",
                topic,
                model_used or settings.ollama_model,
                1 if follow_up_mode else 0,
            ),
        )
        session_id = cur.lastrowid
        await db.executemany(
            "INSERT INTO session_questions (session_id, question_id, question_order) VALUES (?, ?, ?)",
            [(session_id, q["id"], idx) for idx, q in enumerate(questions)],
        )
        await db.commit()

    return session_id, questions


async def receive_ws_msg(user_input: asyncio.Queue) -> dict:
    msg = await user_input.get()
    if msg.get("type") == "websocket.disconnect":
        raise WebSocketDisconnect(code=msg.get("code", 1000))
    return msg


async def wait_for_next_question(websocket: WebSocket, user_input: asyncio.Queue) -> bool:
    while True:
        msg = await receive_ws_msg(user_input)
        if "bytes" in msg:
            await websocket.send_json(
                {
                    "type": "status",
                    "message": "Follow-up mode is complete for this question. Click Next question when you are ready.",
                }
            )
            continue
        try:
            data = json.loads(msg.get("text", "{}"))
        except json.JSONDecodeError:
            continue
        action = data.get("action")
        if action == "end":
            return False
        if action == "next":
            return True


async def speak_and_display(
    websocket: WebSocket,
    text: str,
    mode: str,
    question_index: int | None,
    round_number: int | None,
) -> None:
    await websocket.send_json(
        {
            "type": "interviewer_message",
            "text": text,
            "mode": mode,
            "question_index": question_index,
            "round": round_number,
        }
    )
    try:
        audio_bytes = await tts.speak(text)
    except Exception as exc:
        await websocket.send_json(
            {"type": "status", "message": f"Voice unavailable ({exc}); continuing with text only."}
        )
        audio_bytes = None
    if audio_bytes:
        await websocket.send_bytes(audio_bytes)
    else:
        await websocket.send_json({"type": "audio_end"})


async def save_response_and_score(
    *,
    session_id: int,
    question: dict,
    question_index: int,
    transcript: str,
    duration: float,
    score,
    db_path: str,
) -> int:
    async with aiosqlite.connect(db_path) as db:
        cur = await db.execute(
            "INSERT INTO responses (session_id, question_id, question_order, transcript, audio_duration) VALUES (?,?,?,?,?)",
            (session_id, question["id"], question_index, transcript, duration),
        )
        response_id = cur.lastrowid
        await db.execute(
            """INSERT INTO scores
               (response_id, technical_correctness, depth_completeness,
                communication_clarity, problem_solving, total, llm_feedback, follow_up_asked)
               VALUES (?,?,?,?,?,?,?,?)""",
            (
                response_id,
                score.technical_correctness,
                score.depth_completeness,
                score.communication_clarity,
                score.problem_solving,
                score.total,
                score.llm_feedback,
                score.follow_up_asked,
            ),
        )
        await db.execute(
            """INSERT INTO topic_mastery (topic, avg_score, attempts, last_practiced)
               VALUES (?, ?, 1, CURRENT_TIMESTAMP)
               ON CONFLICT(topic) DO UPDATE SET
                 avg_score = (avg_score * attempts + excluded.avg_score) / (attempts + 1),
                 attempts = attempts + 1,
                 last_practiced = CURRENT_TIMESTAMP""",
            (question["topic"], score.total),
        )
        await db.commit()
    return response_id


async def save_followup_report(response_id: int, report: dict, db_path: str) -> None:
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            """INSERT INTO response_followups (response_id, turns_json, report_json, understanding_score)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(response_id) DO UPDATE SET
                 turns_json = excluded.turns_json,
                 report_json = excluded.report_json,
                 understanding_score = excluded.understanding_score""",
            (
                response_id,
                json.dumps(report.get("turns", [])),
                json.dumps(report),
                float(report.get("understanding_score", 0)),
            ),
        )
        await db.commit()


async def get_session(session_id: int, db_path: str) -> dict | None:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)) as cur:
            row = await cur.fetchone()
    return dict(row) if row else None


async def get_session_questions(session_id: int, db_path: str) -> list[dict]:
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT q.*
               FROM session_questions sq
               JOIN questions q ON q.id = sq.question_id
               WHERE sq.session_id = ?
               ORDER BY sq.question_order""",
            (session_id,),
        ) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]


async def complete_session(session_id: int, db_path: str):
    async with aiosqlite.connect(db_path) as db:
        async with db.execute(
            "SELECT AVG(s.total) FROM scores s JOIN responses r ON r.id = s.response_id WHERE r.session_id = ?",
            (session_id,),
        ) as cur:
            (final_score,) = await cur.fetchone()
        await db.execute(
            "UPDATE sessions SET status='completed', total_score=?, ended_at=CURRENT_TIMESTAMP WHERE id=?",
            (final_score, session_id),
        )
        await db.commit()
    return final_score


async def abandon_session(session_id: int, db_path: str) -> None:
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            """UPDATE sessions
               SET status='abandoned', ended_at=CURRENT_TIMESTAMP
               WHERE id=? AND status='active'""",
            (session_id,),
        )
        await db.commit()
