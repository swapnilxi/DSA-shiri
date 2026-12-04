"""Pytest configuration and shared fixtures for the backend regression suite.

Critical safety rule: no test may ever touch the real learning database at
``voice-learning-ai/data/voicelearning.db``.

Every router in this project opens its own connection with a module-level
``DB_PATH`` string computed at import time, and ``db.database`` likewise holds a
module-level ``DB_PATH`` used by ``init_db()``. A previous version of this file
only rebuilt the SQLAlchemy engine, which left ``init_db()`` writing the schema
into the *production* database while the tests queried an empty temp file. That
is why the suite failed with ``no such table: scores``.

The fixtures below patch every module-level ``DB_PATH`` to a per-test temporary
file before the schema is created, so tests are hermetic.
"""
from __future__ import annotations

import sys
from pathlib import Path

import pytest
import pytest_asyncio

# Make the backend package importable when pytest runs from the backend directory.
_BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(_BACKEND_DIR.parent))
sys.path.insert(0, str(_BACKEND_DIR))


def pytest_configure(config):
    config.addinivalue_line("markers", "asyncio: mark test as an asyncio test")


def _redirect_all_db_paths(path: str, monkeypatch) -> None:
    """Point every module-level DB_PATH at the ephemeral database."""
    import db.database as db_module
    import routers.practice as practice_module
    import routers.interview as interview_module
    import routers.progress as progress_module

    monkeypatch.setattr(db_module, "DB_PATH", path)
    monkeypatch.setattr(db_module, "DATABASE_URL", f"sqlite+aiosqlite:///{path}")
    monkeypatch.setattr(practice_module, "DB_PATH", path)
    monkeypatch.setattr(interview_module, "DB_PATH", path)
    monkeypatch.setattr(progress_module, "DB_PATH", path)


@pytest_asyncio.fixture
async def db_path(tmp_path, monkeypatch):
    """Create a fresh database with the real schema, seeded with minimal context.

    Yields the temp database path. Nothing here writes outside ``tmp_path``.
    """
    import aiosqlite

    path = str(tmp_path / "test.db")
    _redirect_all_db_paths(path, monkeypatch)

    import db.database as db_module

    await db_module.init_db()

    async with aiosqlite.connect(path) as db:
        await db.execute(
            "INSERT INTO questions (id, topic, question, difficulty, company, category, expected_keywords) "
            "VALUES (1, 'Algorithms', 'Two-sum', 'Medium', 'All companies', 'DSA', '')"
        )
        await db.execute(
            "INSERT INTO user_learning_profile (id, total_xp, level, streak_days, last_active_date, quest_date) "
            "VALUES (1, 0, 1, 1, '2026-01-01', '2026-01-01')"
        )
        await db.commit()

    yield path


@pytest.fixture
def chat_stub(monkeypatch):
    """Install a controllable stand-in for the LLM used by the practice router.

    Returns a list; append a ``str`` for a normal response, or an ``Exception``
    instance to simulate a provider failure.
    """
    responses: list[object] = []

    async def _chat(messages, model=None):
        if not responses:
            raise AssertionError("chat stub was called more times than expected")
        value = responses.pop(0)
        if isinstance(value, BaseException):
            raise value
        return value

    import routers.practice as practice_module

    monkeypatch.setattr(practice_module, "_llm_chat", _chat)
    return responses
