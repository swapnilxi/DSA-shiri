"""
Resume / document → questions router.
"""
import os
from typing import Optional

import aiosqlite
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from config import settings
from services.resume_service import (
    MAX_STORED_CHARS,
    build_messages_daily,
    extract_text,
    normalise_company,
    run_llm,
    run_llm_with_messages,
    save_questions_to_db,
)

router = APIRouter(prefix="/resume", tags=["resume"])

DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", settings.database_path)
)


class GenerateFromIdsRequest(BaseModel):
    resume_ids: list[int]
    num_questions: int = 10
    difficulty: str = "Mixed"
    model: Optional[str] = None
    topics: Optional[str] = None


class CategorySpec(BaseModel):
    name: str
    count: int


class DailyPracticeRequest(BaseModel):
    categories: list[CategorySpec]
    company: Optional[str] = None
    context: Optional[str] = None
    resume_ids: Optional[list[int]] = None
    difficulty: str = "Mixed"
    model: Optional[str] = None


@router.get("/history")
async def list_resumes(limit: int = 50):
    """All saved resumes, newest first."""
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT id, filename, questions_generated, uploaded_at,
                      SUBSTR(parsed_text, 1, 200) AS preview
               FROM resumes ORDER BY id DESC LIMIT ?""",
            (limit,),
        ) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]


@router.delete("/history/{resume_id}")
async def delete_resume(resume_id: int):
    async with aiosqlite.connect(DB_PATH) as db:
        cur = await db.execute("SELECT id FROM resumes WHERE id = ?", (resume_id,))
        if not await cur.fetchone():
            raise HTTPException(404, "Resume not found.")
        await db.execute("DELETE FROM resumes WHERE id = ?", (resume_id,))
        await db.commit()
    return {"deleted": resume_id}


@router.post("/save")
async def save_questions(questions: list[dict]):
    """Persist a list of already-generated questions to the DB."""
    if not questions:
        raise HTTPException(400, "No questions provided.")

    async with aiosqlite.connect(DB_PATH) as db:
        inserted, skipped = await save_questions_to_db(db, questions)
        await db.commit()
    return {"inserted": inserted, "skipped": skipped}


@router.post("/upload")
async def upload_to_library(file: UploadFile = File(...)):
    """Extract text from a file and save it to the resume library without generating questions."""
    if not file.filename:
        raise HTTPException(400, "No filename provided.")
    raw_bytes = await file.read()
    context = extract_text(file.filename, raw_bytes)
    if not context.strip():
        raise HTTPException(400, "Could not extract any text from the file.")
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "INSERT INTO resumes (filename, parsed_text, questions_generated) VALUES (?, ?, ?)",
            (file.filename, context[:MAX_STORED_CHARS], 0),
        )
        resume_id = cursor.lastrowid
        await db.commit()
    return {"id": resume_id, "filename": file.filename}


@router.post("/generate-from-ids")
async def generate_from_saved(req: GenerateFromIdsRequest):
    """Generate questions from one or more saved resumes by their IDs."""
    if not req.resume_ids:
        raise HTTPException(400, "Provide at least one resume_id.")

    num_questions = max(1, min(req.num_questions, 30))
    llm_model = req.model or settings.ollama_model

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        placeholders = ",".join("?" * len(req.resume_ids))
        async with db.execute(
            f"SELECT id, filename, parsed_text FROM resumes WHERE id IN ({placeholders})",
            req.resume_ids,
        ) as cur:
            rows = [dict(r) for r in await cur.fetchall()]

    if not rows:
        raise HTTPException(404, "None of the provided resume IDs were found.")

    source_names = ", ".join(r["filename"] for r in rows)
    combined_text = "\n\n---\n\n".join(
        f"[{r['filename']}]\n{r['parsed_text'] or ''}" for r in rows
    )

    if req.topics and req.topics.strip():
        combined_text = (
            f"[Topics / Additional Context]\n{req.topics.strip()}\n\n---\n\n{combined_text}"
        )
        source_names = f"topics + {source_names}"

    clean = await run_llm(combined_text, num_questions, req.difficulty, llm_model)

    return {
        "questions": clean,
        "inserted": 0,
        "skipped": 0,
        "source": source_names,
        "model_used": llm_model,
    }


@router.post("/generate")
async def generate_from_source(
    file: Optional[UploadFile] = File(None),
    topics: Optional[str] = Form(None),
    num_questions: int = Form(10),
    difficulty: str = Form("Mixed"),
    model: Optional[str] = Form(None),
    save: bool = Form(False),
):
    if not file and not (topics and topics.strip()):
        raise HTTPException(400, "Provide a file upload or enter topics text.")

    if file and file.filename:
        raw_bytes = await file.read()
        context = extract_text(file.filename, raw_bytes)
        source = file.filename
    else:
        context = (topics or "").strip()
        source = "topics"

    if not context.strip():
        raise HTTPException(400, "Could not extract any text from the input.")

    num_questions = max(1, min(num_questions, 30))
    llm_model = model or settings.ollama_model

    clean = await run_llm(context, num_questions, difficulty, llm_model)

    inserted = skipped = 0
    async with aiosqlite.connect(DB_PATH) as db:
        if file and file.filename:
            await db.execute(
                "INSERT INTO resumes (filename, parsed_text, questions_generated) VALUES (?, ?, ?)",
                (source, context[:MAX_STORED_CHARS], len(clean) if save else 0),
            )

        if save:
            if not (file and file.filename):
                await db.execute(
                    "INSERT INTO resumes (filename, parsed_text, questions_generated) VALUES (?, ?, ?)",
                    (source, context[:MAX_STORED_CHARS], len(clean)),
                )
            inserted, skipped = await save_questions_to_db(db, clean, source)

        await db.commit()

    return {
        "questions": clean,
        "inserted": inserted,
        "skipped": skipped,
        "source": source,
        "model_used": llm_model,
    }


@router.post("/daily-practice")
async def generate_daily_practice(req: DailyPracticeRequest):
    """Generate a set of questions distributed across selected categories for daily practice."""
    if not req.categories:
        raise HTTPException(400, "Provide at least one category.")

    total = sum(c.count for c in req.categories)
    if total < 1 or total > 60:
        raise HTTPException(400, "Total questions must be between 1 and 60.")

    llm_model = req.model or settings.ollama_model
    context_parts: list[str] = []

    if req.resume_ids:
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            placeholders = ",".join("?" * len(req.resume_ids))
            async with db.execute(
                f"SELECT filename, parsed_text FROM resumes WHERE id IN ({placeholders})",
                req.resume_ids,
            ) as cur:
                resume_rows = [dict(r) for r in await cur.fetchall()]
        for r in resume_rows:
            context_parts.append(f"[{r['filename']}]\n{r['parsed_text'] or ''}")

    if req.context and req.context.strip():
        context_parts.insert(0, f"[User Context]\n{req.context.strip()}")

    combined_context = "\n\n---\n\n".join(context_parts)
    categories_payload = [{"name": c.name, "count": c.count} for c in req.categories]

    messages = build_messages_daily(
        combined_context,
        categories_payload,
        req.difficulty,
        req.company,
    )
    clean = await run_llm_with_messages(messages, llm_model)

    if req.company and req.company != "all":
        for question in clean:
            question["company"] = req.company
    else:
        for question in clean:
            question["company"] = normalise_company(question.get("company"))

    source_parts = []
    if req.context and req.context.strip():
        source_parts.append("context")
    if req.resume_ids:
        source_parts.append(f"{len(req.resume_ids)} file(s)")
    if req.company and req.company != "all":
        source_parts.append(req.company)
    source = "daily-practice" + (f" ({', '.join(source_parts)})" if source_parts else "")

    return {
        "questions": clean,
        "inserted": 0,
        "skipped": 0,
        "source": source,
        "model_used": llm_model,
    }
