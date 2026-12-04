"""Helpers for persisting runtime configuration into `.env`."""
from __future__ import annotations

import os

DEFAULT_ENV_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", ".env")
)


def upsert_env(path: str, key: str, value: str) -> None:
    """Write or update a KEY=value line in a `.env` file."""
    lines: list[str] = []
    found = False
    if os.path.exists(path):
        with open(path) as f:
            lines = f.readlines()
        for i, line in enumerate(lines):
            if line.startswith(f"{key}=") or line.startswith(f"{key} ="):
                lines[i] = f"{key}={value}\n"
                found = True
                break
    if not found:
        lines.append(f"{key}={value}\n")
    with open(path, "w") as f:
        f.writelines(lines)
