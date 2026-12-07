from __future__ import annotations

import sqlite3
from pathlib import Path

from .config import DB_SCRIPT, DEFAULT_SQLITE_PATH, SEED_SCRIPT


def initialize_sqlite(path: Path, *, run_seed: bool = True) -> None:
    """Create a SQLite database from the designed DDL and optional seed data."""
    if not DB_SCRIPT.exists():
        raise FileNotFoundError(f"DDL script not found: {DB_SCRIPT}")
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    try:
        connection.executescript(DB_SCRIPT.read_text(encoding="utf-8"))
        if run_seed and SEED_SCRIPT.exists():
            connection.executescript(SEED_SCRIPT.read_text(encoding="utf-8"))
        connection.commit()
    finally:
        connection.close()


def ensure_sqlite_database(path: Path | None = None) -> Path:
    target = path or DEFAULT_SQLITE_PATH
    if not target.exists():
        initialize_sqlite(target)
    return target


if __name__ == "__main__":  # pragma: no cover - manual helper
    created = ensure_sqlite_database()
    print(f"SQLite database ready: {created}")
