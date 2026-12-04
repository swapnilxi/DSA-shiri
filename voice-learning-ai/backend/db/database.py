import csv
import os
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from config import settings

BACKEND_DIR = os.path.dirname(os.path.dirname(__file__))
DB_PATH = os.path.abspath(os.path.join(BACKEND_DIR, settings.database_path))
DATABASE_URL = f"sqlite+aiosqlite:///{DB_PATH}"

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session


async def init_db(*, seed_questions: bool = False):
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    with open(schema_path) as f:
        sql = f.read()

    import aiosqlite
    async with aiosqlite.connect(DB_PATH) as conn:
        await conn.executescript(sql)
        await _ensure_schema_migrations(conn)
        if seed_questions:
            await _seed_careerverse_questions(conn)
        await conn.commit()


async def _seed_careerverse_questions(conn):
    """Import the shipped curriculum once, preserving existing rows and user deletions."""
    bank = Path(BACKEND_DIR).parent / "data" / "question_banks" / "careerverse_practice.csv"
    if not bank.is_file():
        return

    await conn.execute(
        "CREATE TABLE IF NOT EXISTS imported_question_banks (version TEXT PRIMARY KEY)"
    )
    async with conn.execute(
        "INSERT OR IGNORE INTO imported_question_banks VALUES (?)", ("careerverse-v1",)
    ) as marker:
        if marker.rowcount == 0:
            return

    with bank.open(newline="", encoding="utf-8") as source:
        await conn.executemany(
            """INSERT INTO questions
               (topic, question, difficulty, category, expected_keywords, source_file)
               SELECT :topic, :question, :difficulty, :category, :expected_keywords, :source_file
               WHERE NOT EXISTS (
                   SELECT 1 FROM questions WHERE LOWER(TRIM(question)) = LOWER(TRIM(:question))
               )""",
            [dict(row, source_file=bank.name) for row in csv.DictReader(source)],
        )


async def _ensure_schema_migrations(conn):
    await _ensure_column(conn, "sessions", "follow_up_mode", "INTEGER DEFAULT 0")
    await _ensure_column(conn, "dsa_submissions", "solve_awarded", "INTEGER DEFAULT 0")
    await _ensure_solved_rewards_table(conn)
    await _ensure_dsa_topic_mastery_table(conn)


async def _ensure_column(conn, table: str, column: str, definition: str):
    async with conn.execute(f"PRAGMA table_info({table})") as cur:
        rows = await cur.fetchall()
    existing = {row[1] for row in rows}
    if column not in existing:
        await conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


async def _ensure_solved_rewards_table(conn):
    """Create the authoritative per-question solve-reward lock table if missing."""
    import aiosqlite

    async with conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='solved_question_rewards'"
    ) as cur:
        exists = await cur.fetchone()
    if not exists:
        await conn.execute(
            """CREATE TABLE solved_question_rewards (
               id INTEGER PRIMARY KEY AUTOINCREMENT,
               question_id INTEGER NOT NULL,
               submission_id INTEGER NOT NULL,
               awarded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
               FOREIGN KEY (submission_id) REFERENCES dsa_submissions(id),
               UNIQUE (question_id)
               )"""
        )
        await conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_solved_question_rewards_question ON solved_question_rewards(question_id)"
        )


async def _ensure_dsa_topic_mastery_table(conn):
    """Ensure the DSA-only topic mastery table exists.

    This table is the isolated storage for DSA coding mastery evidence.
    Interview scoring must never write here; it continues to update the existing
    `topic_mastery` table. We do not migrate existing mixed rows into this table.
    """
    import aiosqlite

    async with conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='dsa_topic_mastery'"
    ) as cur:
        exists = await cur.fetchone()
    if not exists:
        await conn.execute(
            """CREATE TABLE dsa_topic_mastery (
               topic TEXT UNIQUE NOT NULL,
               avg_score REAL DEFAULT 0,
               attempts INTEGER DEFAULT 0,
               last_practiced DATETIME
               )"""
        )
        await conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_dsa_topic_mastery_topic ON dsa_topic_mastery(topic)"
        )


async def _backfill_solved_rewards(conn):
    """Populate solved_question_rewards from legacy accepted submissions.

    The legacy rule was: one solve reward per question, awarded on the first
    accepted submission. We preserve that intent without changing historical
    submission/XP records: we only create the reward lock entries so future
    retries cannot re-award the solve XP.
    """
    await conn.execute(
        "INSERT OR IGNORE INTO solved_question_rewards (question_id, submission_id) "
        "SELECT MIN(id), MIN(id) "
        "FROM dsa_submissions "
        "WHERE status = 'accepted' AND code IS NOT NULL "
        "GROUP BY question_id"
    )
    await conn.commit()


async def _backfill_solved_rewards_from_legacy_submissions(conn):
    """Backfill helper used by migration tests.

    This is intentionally separate from `_backfill_solved_rewards` so the
    production migration path stays minimal and the test path can call the same
    SQL explicitly and assert the result.
    """
    await conn.execute(
        "INSERT OR IGNORE INTO solved_question_rewards (question_id, submission_id) "
        "SELECT MIN(id), MIN(id) "
        "FROM dsa_submissions "
        "WHERE status = 'accepted' AND code IS NOT NULL "
        "GROUP BY question_id"
    )
    await conn.commit()
