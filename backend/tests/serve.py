"""Run the compiled app on an isolated, freshly migrated database for Playwright."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
from alembic import command
from alembic.config import Config


def main():
    if not Path("dist/app.html").is_file():
        raise SystemExit("Run npm run build before starting browser tests.")
    with TemporaryDirectory(prefix="prism-e2e-") as folder:
        os.environ.update(
            DATABASE_URL=f"sqlite:///{folder}/test.sqlite",
            FRONTEND_URL="http://127.0.0.1:8791",
            COOKIE_SECURE="0",
            FIREBASE_API_KEY="", FIREBASE_PROJECT_ID="", PRISM_DEMOS="1", RESUME_PUBLIC_URL="",
            GEMINI_API_KEY="",
            GROQ_API_KEY="",
            PRISM_OLLAMA_MODEL="",
            YOUTUBE_API_KEY="",
            CODE_RUNNER_URL="",
        )
        command.upgrade(Config("alembic.ini"), "head")
        uvicorn.run("backend.main:app", host="127.0.0.1", port=8791, log_level="warning")


if __name__ == "__main__":
    main()
