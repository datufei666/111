from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...database import get_db
from ...services.authz import AuthContext, get_permission_catalog
from ...services.serializers import permission_payload
from ...utils import ok
from ..deps import permission_dependency

router = APIRouter(prefix="/api/v1", tags=["permissions"])


@router.get("/permissions")
def permissions(
    context: Annotated[AuthContext, Depends(permission_dependency("permission:catalog:read", require_institution=True))],
    db: Annotated[Session, Depends(get_db)],
):
    return ok([permission_payload(item) for item in get_permission_catalog(db, context)])
