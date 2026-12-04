"""Resume document extraction, question generation, and persistence helpers."""
from __future__ import annotations

import io
import json
import re

import aiosqlite
from fastapi import HTTPException

from services.llm import chat

VALID_DIFFICULTIES = {"Easy", "Medium", "Hard"}
MAX_STORED_CHARS = 8000
MAX_CONTEXT_CHARS = 8000


def normalise_company(value: object) -> str:
    company = str(value or "").strip()
    if not company or company.casefold() in {"none", "null", "n/a", "na", "unknown"}:
        return "General"
    return company


def extract_pdf(data: bytes) -> str:
    try:
        import pypdf

        reader = pypdf.PdfReader(io.BytesIO(data))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except ImportError:
        raise HTTPException(500, "pypdf not installed — run: pip install pypdf")


def extract_docx(data: bytes) -> str:
    try:
        import docx

        doc = docx.Document(io.BytesIO(data))
        return "\n".join(p.text for p in doc.paragraphs)
    except ImportError:
        raise HTTPException(500, "python-docx not installed — run: pip install python-docx")


def extract_text(filename: str, data: bytes) -> str:
    ext = filename.lower().rsplit(".", 1)[-1]
    if ext == "pdf":
        return extract_pdf(data)
    if ext in ("docx", "doc"):
        return extract_docx(data)
    if ext in ("txt", "md"):
        return data.decode("utf-8", errors="replace")
    raise HTTPException(400, f"Unsupported file type: .{ext}  (use PDF, DOCX, or TXT)")


def build_messages(context: str, num_questions: int, difficulty: str) -> list[dict]:
    diff_line = (
        f"All questions must be {difficulty} difficulty."
        if difficulty != "Mixed"
        else "Use a mix of Easy, Medium, and Hard difficulties."
    )
    system = (
        "You are an expert technical interviewer. "
        "Return ONLY a valid JSON array — no markdown, no extra text.\n"
        "Each element must have exactly these keys:\n"
        '  "topic"            – broad category (e.g. "System Design", "Algorithms", "Behavioral")\n'
        '  "question"         – the interview question\n'
        '  "difficulty"       – "Easy" | "Medium" | "Hard"\n'
        '  "company"          – one or more likely company tags, comma-separated '
        '(e.g. "Google", "Microsoft", "Apple, Google", or "General")\n'
        '  "category"         – specific sub-topic\n'
        '  "expected_keywords"– comma-separated key concepts the answer should cover\n'
        "Example: "
        '[{"topic":"Algorithms","question":"...","difficulty":"Medium",'
        '"company":"Google","category":"Dynamic Programming",'
        '"expected_keywords":"memoization,DP table"}]'
    )
    user = (
        f"Generate exactly {num_questions} interview questions based on the context below. "
        f"{diff_line}\n\n"
        f"Context:\n{context[:MAX_CONTEXT_CHARS]}"
    )
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def build_messages_daily(
    context: str,
    categories: list[dict],
    difficulty: str,
    company: str | None = None,
) -> list[dict]:
    category_breakdown = "\n".join(
        f"  - {cat['name']}: {cat['count']} question{'s' if cat['count'] != 1 else ''}"
        for cat in categories
    )
    total = sum(cat["count"] for cat in categories)
    cat_names = ", ".join(repr(c["name"]) for c in categories)
    diff_line = (
        f"All questions must be {difficulty} difficulty."
        if difficulty != "Mixed"
        else "Use a mix of Easy, Medium, and Hard difficulties."
    )
    company_line = (
        f'Every question must use exactly "{company}" in its "company" field.'
        if company and company != "all"
        else "Choose the most relevant company tag for each question; use General when no company is especially relevant."
    )
    context_section = (
        f"Use the following context to tailor the questions:\n{context[:MAX_CONTEXT_CHARS]}"
        if context.strip()
        else "Generate general interview questions appropriate for each category."
    )
    system = (
        "You are an expert technical interviewer creating a daily practice question set. "
        "Return ONLY a valid JSON array — no markdown, no extra text.\n"
        "Each element must have exactly these keys:\n"
        '  "topic"             – broad subject area\n'
        '  "question"          – the interview question text\n'
        '  "difficulty"        – "Easy" | "Medium" | "Hard"\n'
        '  "company"           – one or more likely company tags, comma-separated '
        '(e.g. "Google", "Microsoft", "Apple, Google", or "General")\n'
        '  "category"          – MUST be exactly one of the category names listed in the request\n'
        '  "expected_keywords" – comma-separated key concepts the answer should cover\n'
    )
    user = (
        f"Generate exactly {total} interview questions for a daily practice session.\n"
        f"Distribute them across these categories:\n{category_breakdown}\n\n"
        f"IMPORTANT: The 'category' field for each question MUST exactly match one of: {cat_names}\n"
        f"{company_line}\n"
        f"{diff_line}\n\n"
        f"{context_section}"
    )
    return [{"role": "system", "content": system}, {"role": "user", "content": user}]


def parse_llm_output(raw: str) -> list[dict]:
    match = re.search(r"\[.*\]", raw, re.DOTALL)
    if not match:
        raise ValueError("No JSON array found in LLM output")
    return json.loads(match.group(0))


def normalise_questions(questions: list[dict]) -> list[dict]:
    clean = []
    for q in questions:
        text = (q.get("question") or "").strip()
        if not text:
            continue
        diff = (q.get("difficulty") or "Medium").strip().capitalize()
        if diff not in VALID_DIFFICULTIES:
            diff = "Medium"
        clean.append(
            {
                "topic": (q.get("topic") or "General").strip(),
                "question": text,
                "difficulty": diff,
                "company": normalise_company(q.get("company")),
                "category": (q.get("category") or "").strip(),
                "expected_keywords": (q.get("expected_keywords") or "").strip(),
            }
        )
    return clean


async def run_llm_with_messages(messages: list[dict], model: str) -> list[dict]:
    try:
        raw_output = await chat(messages, model=model)
    except Exception as exc:
        raise HTTPException(502, f"LLM error: {exc}")
    try:
        questions = parse_llm_output(raw_output)
    except Exception:
        raise HTTPException(
            502, f"LLM returned unparseable output. Preview: {raw_output[:400]}"
        )
    clean = normalise_questions(questions)
    if not clean:
        raise HTTPException(502, "LLM produced no valid questions.")
    return clean


async def run_llm(context: str, num_questions: int, difficulty: str, model: str) -> list[dict]:
    messages = build_messages(context, num_questions, difficulty)
    return await run_llm_with_messages(messages, model)


async def save_questions_to_db(
    db: aiosqlite.Connection, questions: list[dict], default_source: str | None = None
) -> tuple[int, int]:
    inserted = skipped = 0
    for q in questions:
        text = (q.get("question") or "").strip()
        if not text:
            continue
        diff = (q.get("difficulty") or "Medium").strip().capitalize()
        if diff not in VALID_DIFFICULTIES:
            diff = "Medium"
        cur = await db.execute(
            "SELECT id FROM questions WHERE LOWER(TRIM(question)) = LOWER(TRIM(?))",
            (text,),
        )
        if await cur.fetchone() is None:
            await db.execute(
                """INSERT INTO questions
                       (topic, question, difficulty, company, category, expected_keywords, source_file)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    (q.get("topic") or "General").strip(),
                    text,
                    diff,
                    (q.get("company") or "General").strip(),
                    (q.get("category") or "").strip(),
                    (q.get("expected_keywords") or "").strip(),
                    default_source or (q.get("source") or "manual"),
                ),
            )
            inserted += 1
        else:
            skipped += 1
    return inserted, skipped
