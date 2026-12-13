import os
import time
from collections import defaultdict, deque
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from . import auth, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms

app = FastAPI(title="PRISM academic workspace",version="3.0")
for module in (auth, demo, learning, dashboard, notebooks, sources, artifacts, practice, tools, canvas, review, benchmark, jobs, integrations, notes, classrooms):
    app.include_router(module.router)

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
        key = (request.client.host,request.url.path in ("/api/login","/api/register"))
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
    return response

@app.get("/api/health")
def health():
    return {"status":"ok"}

# Serve the built SPA and API under one origin in container deployments.
from pathlib import Path
from fastapi import HTTPException
from fastapi.responses import FileResponse
dist=Path(__file__).resolve().parents[1]/"dist"

@app.get("/{path:path}",include_in_schema=False)
def frontend(path:str):
    if path.startswith("api/") or path=="api" or not dist.is_dir():
        raise HTTPException(404,"Route not found.")
    file=(dist/path).resolve()
    if not file.is_relative_to(dist):
        raise HTTPException(404,"Route not found.")
    if file.is_file():
        return FileResponse(file)
    if "." in Path(path).name:
        raise HTTPException(404,"Asset not found.")
    return FileResponse(dist/"index.html")
