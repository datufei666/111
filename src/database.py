from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from .config import AUTO_INIT_DB, DATABASE_URL, is_sqlite, sqlite_path_from_url
from .db_init import ensure_sqlite_database
from .models.base import Base


def _engine_kwargs(url: str) -> dict:
    if url.startswith("sqlite"):
        return {"connect_args": {"check_same_thread": False}}
    return {"pool_pre_ping": True}


engine: Engine = create_engine(DATABASE_URL, future=True, **_engine_kwargs(DATABASE_URL))
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False, future=True)


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    if dbapi_connection.__class__.__module__.startswith("sqlite3"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys = ON")
        cursor.close()


def get_db() -> Generator[Session, None, None]:
    session = SessionLocal()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def init_database() -> None:
    """Initialize the MVP SQLite database if enabled.

    MySQL production uses the migration plan from docs/design/db; it is not
    created automatically here.
    """
    if not AUTO_INIT_DB or not is_sqlite():
        return
    path = sqlite_path_from_url()
    if path is None:
        return
    ensure_sqlite_database(path)


def build_engine(url: str) -> Engine:
    return create_engine(url, future=True, **_engine_kwargs(url))


def build_session_factory(bound_engine: Engine) -> sessionmaker[Session]:
    return sessionmaker(bind=bound_engine, autoflush=False, expire_on_commit=False, future=True)


__all__ = ["Base", "build_engine", "build_session_factory", "engine", "get_db", "init_database", "SessionLocal"]
