from __future__ import annotations

import secrets
from datetime import datetime
from typing import Any

from .errors import bad_request, unprocessable


def local_now() -> str:
    """Return Asia/Shanghai wall-clock time in the DB's ISO 8601 format."""
    # MVP keeps database timestamps timezone-naive; the semantic timezone
    # is Asia/Shanghai (same convention as the existing edu-data project).
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def new_request_id() -> str:
    return "req_" + secrets.token_hex(5)


def ok(data: Any = None) -> dict[str, Any]:
    return {"code": 0, "message": "ok", "data": data}


def fail(code: str, message: str) -> dict[str, Any]:
    return {"code": code, "message": message, "data": None}


def pagination(page_no: int, page_size: int) -> tuple[int, int]:
    if page_no < 1:
        raise bad_request("INVALID_PAGE_NO", "pageNo 必须大于等于 1")
    if page_size < 1 or page_size > 100:
        raise unprocessable("INVALID_PAGE_SIZE", "pageSize 必须在 1 到 100 之间")
    return (page_no - 1) * page_size, page_size


def page_payload(items: list[Any], total: int, page_no: int, page_size: int) -> dict[str, Any]:
    return {"list": items, "pageNo": page_no, "pageSize": page_size, "total": total}


def mask_mobile(value: str | None) -> str | None:
    if not value:
        return value
    return value[:3] + "****" + value[-4:] if len(value) >= 7 else "****"


def mask_email(value: str | None) -> str | None:
    if not value or "@" not in value:
        return value
    local, domain = value.split("@", 1)
    return local[:2] + "***@" + domain
