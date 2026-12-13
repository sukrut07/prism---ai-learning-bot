"""Serve the public previews, application shell and compiled assets."""

import re
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, RedirectResponse

router = APIRouter()
DIST = Path(__file__).resolve().parents[1] / "dist"
PUBLIC = {"": "index.html", "sample": "sample/index.html"}
ALIASES = {"index.html": "/", "sample/": "/sample", "sample/index.html": "/sample"}
APP_ROUTE = re.compile(
    r"(?:login|capture|workspace|local/(?:practice|library|progress)|notebooks(?:/[^/]+){0,2})/?"
)
MEDIA = {"sitemap.xml": "application/xml", "robot.md": "text/markdown"}


@router.api_route("/{path:path}", methods=["GET", "HEAD"], include_in_schema=False)
def frontend(path: str, request: Request):
    if path in ALIASES:
        query = "?" + request.url.query if request.url.query else ""
        return RedirectResponse(ALIASES[path] + query, status_code=308)

    if path in PUBLIC:
        filename = PUBLIC[path]
    elif path == "app.html" or APP_ROUTE.fullmatch(path):
        filename = "app.html"
    elif path.startswith("api/") or path.endswith(".html"):
        raise HTTPException(404, "Route not found.")
    else:
        filename = path

    file = (DIST / filename).resolve()
    if not file.is_relative_to(DIST) or not file.is_file():
        raise HTTPException(404, "Route not found.")
    return FileResponse(file, media_type=MEDIA.get(filename))
