from __future__ import annotations

import os
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SRC_DIR.parent
DB_SCRIPT = PROJECT_ROOT / "docs" / "design" / "db" / "script.sql"
SEED_SCRIPT = PROJECT_ROOT / "docs" / "design" / "db" / "init_data.sql"
DEFAULT_SQLITE_PATH = PROJECT_ROOT / "edu_mvp.db"

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}")
AUTO_INIT_DB = os.getenv("AUTO_INIT_DB", "1") not in {"0", "false", "False"}
APP_HOST = os.getenv("APP_HOST", "127.0.0.1")
APP_PORT = int(os.getenv("APP_PORT", "8001"))
AUTHZ_CACHE_TTL_SECONDS = int(os.getenv("AUTHZ_CACHE_TTL_SECONDS", "30"))


def is_sqlite() -> bool:
    return DATABASE_URL.startswith("sqlite")


def sqlite_path_from_url() -> Path | None:
    if not is_sqlite():
        return None
    # sqlite:///absolute/path or sqlite:///relative/path
    raw = DATABASE_URL.removeprefix("sqlite:///")
    return Path(raw)
