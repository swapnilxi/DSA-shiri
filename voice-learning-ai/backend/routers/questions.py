"""
Question bank management — list, filter, upload CSV, and CRUD.
"""
import os
from typing import Optional

import aiosqlite
from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from pydantic import BaseModel

from config import settings
from services.question_bank import (
    RANDOM_FILTER_ALIASES,
    build_practice_set,
    import_csv_questions,
)

router = APIRouter(prefix="/questions", tags=["questions"])

DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", settings.database_path)
)


class QuestionIn(BaseModel):
    topic: str
    question: str
    difficulty: Optional[str] = "Medium"
    company: Optional[str] = None
    category: Optional[str] = None
    expected_keywords: Optional[str] = None


@router.post("/", response_model=dict)
async def create_question(body: QuestionIn):
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            """INSERT INTO questions (topic, question, difficulty, company, category, expected_keywords)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                body.topic,
                body.question,
                body.difficulty or "Medium",
                body.company or None,
                body.category or None,
                body.expected_keywords or None,
            ),
        )
        await db.commit()
        row_id = cur.lastrowid
        async with db.execute("SELECT * FROM questions WHERE id = ?", (row_id,)) as c:
            return dict(await c.fetchone())


@router.put("/{question_id}", response_model=dict)
async def update_question(question_id: int, body: QuestionIn):
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        await db.execute(
            """UPDATE questions
               SET topic=?, question=?, difficulty=?, company=?, category=?, expected_keywords=?
               WHERE id=?""",
            (
                body.topic,
                body.question,
                body.difficulty or "Medium",
                body.company or None,
                body.category or None,
                body.expected_keywords or None,
                question_id,
            ),
        )
        await db.commit()
        async with db.execute("SELECT * FROM questions WHERE id = ?", (question_id,)) as c:
            row = await c.fetchone()
    if not row:
        raise HTTPException(404, "Question not found")
    return dict(row)


@router.get("/random", response_model=list[dict])
async def random_questions(
    categories: Optional[str] = Query(None),
    limit: int = Query(10, le=50),
):
    """Return N random questions, optionally filtered by category (LIKE match on category or topic)."""
    conditions = ["1=1"]
    params: list = []

    if categories:
        cat_list = [c.strip() for c in categories.split(",") if c.strip()]
        if cat_list:
            cat_conditions = []
            for cat in cat_list:
                aliases = RANDOM_FILTER_ALIASES.get(cat.casefold(), [cat])
                alias_conditions = []
                for alias in aliases:
                    alias_conditions.append(
                        "(LOWER(COALESCE(category,'')) LIKE ? OR LOWER(COALESCE(topic,'')) LIKE ?)"
                    )
                    params.extend([f"%{alias.lower()}%", f"%{alias.lower()}%"])
                cat_conditions.append(f"({' OR '.join(alias_conditions)})")
            conditions.append(f"({' OR '.join(cat_conditions)})")

    sql = f"SELECT * FROM questions WHERE {' AND '.join(conditions)} ORDER BY RANDOM() LIMIT ?"
    params.append(limit)

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(sql, params) as cursor:
            rows = await cursor.fetchall()
    return [dict(r) for r in rows]


@router.get("/practice-set", response_model=list[dict])
async def practice_set():
    """Return the fixed 10-question daily practice distribution."""
    return await build_practice_set(DB_PATH)


@router.get("/", response_model=list[dict])
async def list_questions(
    topic: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    company: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    conditions = ["1=1"]
    params: list = []

    if topic:
        conditions.append("topic LIKE ?")
        params.append(f"%{topic}%")
    if difficulty:
        conditions.append("difficulty = ?")
        params.append(difficulty)
    if company:
        conditions.append(
            "(',' || REPLACE(LOWER(company), ' ', '') || ',') "
            "LIKE ('%,' || REPLACE(LOWER(?), ' ', '') || ',%')"
        )
        params.append(company)
    if category:
        conditions.append("LOWER(COALESCE(category,'')) LIKE ?")
        params.append(f"%{category.lower()}%")

    sql = f"SELECT * FROM questions WHERE {' AND '.join(conditions)} ORDER BY id LIMIT ? OFFSET ?"
    params.extend((limit, offset))

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(sql, params) as cursor:
            rows = await cursor.fetchall()
    return [dict(r) for r in rows]


@router.get("/topics")
async def list_topics():
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            "SELECT DISTINCT topic, COUNT(*) as count FROM questions GROUP BY topic ORDER BY topic"
        ) as cur:
            rows = await cur.fetchall()
    return [{"topic": r[0], "count": r[1]} for r in rows]


@router.get("/companies")
async def list_companies():
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            """SELECT company
               FROM questions
               WHERE company IS NOT NULL AND TRIM(company) != ''"""
        ) as cur:
            rows = await cur.fetchall()

    counts: dict[str, dict[str, str | int]] = {}
    for (raw_company,) in rows:
        tags = {tag.strip() for tag in raw_company.split(",") if tag.strip()}
        for tag in tags:
            key = tag.casefold()
            if key not in counts:
                counts[key] = {"company": tag, "count": 0}
            counts[key]["count"] = int(counts[key]["count"]) + 1

    return sorted(counts.values(), key=lambda item: str(item["company"]).casefold())


@router.post("/upload")
async def upload_question_bank(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(400, "Only CSV files are supported")

    contents = await file.read()
    archive_dir = os.path.join(
        os.path.dirname(__file__), "..", "..", "data", "question_banks"
    )
    return await import_csv_questions(file.filename, contents, DB_PATH, archive_dir)


@router.delete("/{question_id}")
async def delete_question(question_id: int):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("DELETE FROM questions WHERE id = ?", (question_id,))
        await db.commit()
    return {"deleted": question_id}
