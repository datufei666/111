from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import APP_HOST, APP_PORT
from .database import init_database
from .errors import AppError
from .utils import fail
from .api.routers.audit import router as audit_router
from .api.routers.institution_users import router as institution_users_router
from .api.routers.me import router as me_router
from .api.routers.organizations import router as organizations_router
from .api.routers.permissions import router as permissions_router
from .api.routers.platform_users import router as platform_users_router
from .api.routers.roles import router as roles_router
from .rbac.router import router as rbac_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_database()
    yield


app = FastAPI(title="EduAuth API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(me_router)
app.include_router(permissions_router)
app.include_router(platform_users_router)
app.include_router(institution_users_router)
app.include_router(roles_router)
app.include_router(organizations_router)
app.include_router(audit_router)
app.include_router(rbac_router)


@app.exception_handler(AppError)
async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content=fail(exc.code, exc.message))


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content=fail("VALIDATION_ERROR", str(exc)))


@app.exception_handler(ValueError)
async def handle_value_error(_: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=400, content=fail("BAD_REQUEST", str(exc)))


@app.get("/health")
def health() -> dict:
    return {"code": 0, "message": "ok", "data": {"status": "ok", "service": "eduauth-backend"}}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.main:app", host=APP_HOST, port=APP_PORT, reload=False)
