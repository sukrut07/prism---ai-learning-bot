import os
import time
from math import ceil
from collections import defaultdict, deque
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from fastapi import Depends
from .db import database, users
from . import frontend
from .launchpad import routes as launchpad
from . import auth, identity, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms, lectures, sharing, compiler, board, playgrounds, mentors, vault, career, pathway

app = FastAPI(title="PRISM academic workspace",version="3.0")
for module in (launchpad, auth, identity, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms, lectures, sharing, compiler, board, playgrounds, mentors, vault, career, pathway):
    app.include_router(module.router)

@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    # Preserve field feedback without echoing credentials, uploaded text or code.
    return JSONResponse({"detail": [
        {k: error[k] for k in ("loc", "msg", "type")} for error in exc.errors()
    ]}, status_code=422)


recent = defaultdict(deque)

def allowed_origins():
    override = os.getenv("FRONTEND_URL", "").strip()
    if override:
        return {url.strip().rstrip("/") for url in override.split(",") if url.strip()}
    if os.getenv("VERCEL_ENV") in ("production", "preview") or os.getenv("VERCEL_URL"):
        hosts = ["VERCEL_URL", "VERCEL_BRANCH_URL"]
        if os.getenv("VERCEL_ENV") == "production":
            hosts.append("VERCEL_PROJECT_PRODUCTION_URL")
        return {"https://" + os.environ[name] for name in hosts if os.getenv(name)}
    return {f"http://{host}:{port}" for host in ("127.0.0.1", "localhost") for port in (5173, 3000)}


def check_write(request: Request):
    origin = request.headers.get("origin")
    if origin and origin not in allowed_origins():
        return JSONResponse({"detail": "Origin rejected."}, 403)
    length = request.headers.get("content-length", "0")
    if not length.isascii() or not length.isdecimal() or len(length) > 19:
        return JSONResponse({"detail": "Invalid content length."}, 400)
    if int(length) > 5_100_000:
        return JSONResponse({"detail": "Request is too large."}, 413)

    path = request.url.path.rstrip("/")
    auth_path = path in ("/api/login", "/api/register") or path.startswith("/api/auth/")
    key = (request.client.host if request.client else "unknown", auth_path)
    now = time.monotonic()
    bucket = recent[key]
    while bucket and bucket[0] <= now - 60:
        bucket.popleft()
    if len(bucket) >= (15 if auth_path else 100):
        retry = max(1, ceil(bucket[0] + 60 - now))
        return JSONResponse({"detail": f"Please retry in {retry} seconds."}, 429,
                            headers={"Retry-After": str(retry)})
    bucket.append(now)


@app.middleware("http")
async def guard(request: Request, call_next):
    response = None
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        response = check_write(request)
    if response is None:
        response = await call_next(request)
    response.headers["Cache-Control"]="no-store"
    response.headers["X-Content-Type-Options"]="nosniff"
    if request.url.path not in ("/", "/sample") and (
        request.url.path.startswith(("/api/", "/docs", "/redoc", "/openapi.json"))
        or response.headers.get("content-type", "").startswith("text/html")
        or response.status_code >= 400
    ):
        response.headers["X-Robots-Tag"] = "noindex, nofollow"
    return response

@app.get("/api/health")
def health(db=Depends(database)):
    try:
        db.execute(select(users.c.preferred_name, users.c.focus_goal).limit(0))
    except SQLAlchemyError:
        return JSONResponse({"status": "unavailable", "database": False}, status_code=503)
    return {"status": "ok", "database": True, "configured": {
        "groq": bool(os.getenv("GROQ_API_KEY", "").strip()),
        "gemini": all(os.getenv(key, "").strip() for key in ("GEMINI_API_KEY", "GEMINI_MODEL")),
        "youtube": bool(os.getenv("YOUTUBE_API_KEY", "").strip()),
        "runner": bool(os.getenv("CODE_RUNNER_URL", "").strip()),
        "firebase": identity.options()["firebase"],
    }}

# Register the frontend fallback after all API routes.
app.include_router(frontend.router)
