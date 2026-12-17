import os
import time
from collections import defaultdict, deque
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from fastapi import Depends
from .db import database, users
from . import frontend
from . import auth, identity, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms, lectures, sharing, compiler, board, playgrounds, mentors, vault, career, pathway

app = FastAPI(title="PRISM academic workspace",version="3.0")
for module in (auth, identity, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms, lectures, sharing, compiler, board, playgrounds, mentors, vault, career, pathway):
    app.include_router(module.router)

@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    # Preserve field feedback without echoing credentials, uploaded text or code.
    return JSONResponse({"detail": [
        {k: error[k] for k in ("loc", "msg", "type")} for error in exc.errors()
    ]}, status_code=422)


recent = defaultdict(deque)

@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method not in ("GET","HEAD","OPTIONS"):
        origin = request.headers.get("origin")
        allowed = os.getenv("FRONTEND_URL","http://127.0.0.1:5173,http://localhost:5173").split(",")
        if origin and origin not in allowed:
            return JSONResponse({"detail":"Origin rejected."},403)
        if int(request.headers.get("content-length","0") or 0)>5_100_000:
            return JSONResponse({"detail":"Request is too large."},413)
        key = (request.client.host,request.url.path in ("/api/login","/api/register") or request.url.path.startswith("/api/auth/"))
        bucket=recent[key]
        now=time.monotonic()
        while bucket and bucket[0]<now-60:
            bucket.popleft()
        if len(bucket)>=(15 if key[1] else 100):
            return JSONResponse({"detail":"Please retry after one minute."},429)
        bucket.append(now)
    response=await call_next(request)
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
