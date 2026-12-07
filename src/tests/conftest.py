from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
os.environ["AUTO_INIT_DB"] = "0"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from src.database import build_engine, get_db
from src.db_init import initialize_sqlite
from src.main import app


@pytest.fixture()
def client(tmp_path):
    db_path = tmp_path / "backend_test.db"
    initialize_sqlite(db_path)
    engine = build_engine(f"sqlite:///{db_path.as_posix()}")
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


def headers(user_id: int, institution_id: int | None = None) -> dict[str, str]:
    result = {"X-User-Id": str(user_id)}
    if institution_id is not None:
        result["X-Institution-Id"] = str(institution_id)
    return result


@pytest.fixture()
def h():
    return headers
