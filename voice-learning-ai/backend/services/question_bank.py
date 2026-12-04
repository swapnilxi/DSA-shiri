"""Question bank query, CSV import, and practice-set selection services."""
from __future__ import annotations

import io
import os

import aiosqlite
import pandas as pd
from fastapi import HTTPException

REQUIRED_COLUMNS = {"topic", "question"}
OPTIONAL_COLUMNS = {"difficulty", "company", "category", "expected_keywords"}

PRACTICE_SET_SLOTS = [
    (
        "DSA",
        1,
        [
            "dsa",
            "algorithms",
            "arrays",
            "dynamic programming",
            "graphs",
            "linked lists",
            "trees",
            "recursion",
            "tries",
        ],
    ),
    ("System Design", 1, ["system design"]),
    ("Real-Life Scenario-Based", 1, ["real-life scenario-based"]),
    ("Large Scale System", 1, ["large scale system"]),
    ("Leadership / Behavioral", 1, ["leadership", "behavioral"]),
    ("Python", 1, ["python"]),
    ("Computer Vision", 3, ["computer vision"]),
]

RANDOM_FILTER_ALIASES = {
    "dsa": [
        "dsa",
        "algorithms",
        "arrays",
        "dynamic programming",
        "graphs",
        "linked lists",
        "trees",
        "recursion",
        "tries",
        "trie",
    ],
    "system design": ["system design", "designing"],
    "computer vision": ["computer vision"],
    "real-life scenario-based": ["real-life scenario-based"],
    "large scale system": ["large scale system"],
    "leadership / behavioral": ["leadership", "behavioral"],
    "python": ["python"],
}


async def build_practice_set(db_path: str) -> list[dict]:
    selected: list[dict] = []
    selected_ids: set[int] = set()
    missing: list[str] = []

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row

        for label, count, aliases in PRACTICE_SET_SLOTS:
            conditions = []
            params: list = []
            for alias in aliases:
                conditions.append(
                    "(LOWER(COALESCE(category,'')) LIKE ? OR LOWER(COALESCE(topic,'')) LIKE ?)"
                )
                params.extend([f"%{alias.lower()}%", f"%{alias.lower()}%"])

            excluded = ""
            if selected_ids:
                placeholders = ",".join("?" * len(selected_ids))
                excluded = f" AND id NOT IN ({placeholders})"
                params.extend(selected_ids)
            if label == "System Design":
                excluded += (
                    " AND LOWER(COALESCE(category,'')) NOT LIKE '%large scale%'"
                    " AND LOWER(COALESCE(topic,'')) NOT LIKE '%large scale%'"
                )
            params.append(count)

            async with db.execute(
                f"""SELECT * FROM questions
                    WHERE ({' OR '.join(conditions)}){excluded}
                    ORDER BY RANDOM() LIMIT ?""",
                params,
            ) as cursor:
                rows = [dict(row) for row in await cursor.fetchall()]

            if len(rows) < count:
                missing.append(f"{label} ({count - len(rows)} missing)")
                continue

            for row in rows:
                row["practice_category"] = label
                selected.append(row)
                selected_ids.add(row["id"])

        if missing:
            raise HTTPException(
                409,
                "Cannot build the 10-question Practice Set. Add questions for: "
                + ", ".join(missing),
            )

        placeholders = ",".join("?" * len(selected_ids))
        async with db.execute(
            f"SELECT * FROM questions WHERE id NOT IN ({placeholders}) ORDER BY RANDOM() LIMIT 1",
            list(selected_ids),
        ) as cursor:
            random_row = await cursor.fetchone()

    if not random_row:
        raise HTTPException(409, "Cannot add the final random question.")

    random_question = dict(random_row)
    random_question["practice_category"] = "Random"
    selected.append(random_question)
    return selected


def parse_csv_questions(contents: bytes) -> list[dict]:
    try:
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception as exc:
        raise HTTPException(400, f"Could not parse CSV: {exc}")

    missing = REQUIRED_COLUMNS - set(df.columns.str.lower())
    if missing:
        raise HTTPException(400, f"CSV missing required columns: {missing}")

    df.columns = df.columns.str.lower()
    df["topic"] = df["topic"].astype(str).str.strip()
    df["question"] = df["question"].astype(str).str.strip()
    df = df[
        (df["topic"] != "")
        & (df["topic"] != "nan")
        & (df["question"] != "")
        & (df["question"] != "nan")
    ]

    for col in OPTIONAL_COLUMNS:
        if col not in df.columns:
            df[col] = None
    if "difficulty" in df.columns:
        df["difficulty"] = df["difficulty"].fillna("Medium").replace("", "Medium")
    else:
        df["difficulty"] = "Medium"

    return df[
        ["topic", "question", "difficulty", "company", "category", "expected_keywords"]
    ].to_dict("records")


async def import_csv_questions(
    filename: str, contents: bytes, db_path: str, archive_dir: str
) -> dict:
    rows = parse_csv_questions(contents)
    inserted = 0

    async with aiosqlite.connect(db_path) as db:
        for row in rows:
            await db.execute(
                """INSERT INTO questions (topic, question, difficulty, company, category, expected_keywords, source_file)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    row["topic"],
                    row["question"],
                    row["difficulty"],
                    row["company"],
                    row["category"],
                    row["expected_keywords"],
                    filename,
                ),
            )
            inserted += 1
        await db.commit()

    os.makedirs(archive_dir, exist_ok=True)
    save_path = os.path.join(archive_dir, filename)
    with open(save_path, "wb") as f:
        f.write(contents)

    return {"inserted": inserted, "filename": filename}
