"""Optional trusted Wi-Fi preview. Exposes only the token-protected résumé reader."""

from fastapi import FastAPI
from .career import verify

app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
app.add_api_route("/api/career/verify/{token}", verify, methods=["GET"])
