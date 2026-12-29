"""Start the development API with a dedicated SQLite database and local tutor."""
import os

import uvicorn
from alembic import command
from alembic.config import Config


def main():
    os.environ.setdefault("PRISM_LOCAL_TEX","1")
    os.environ.update(
        DATABASE_URL="sqlite:///./prism-local.sqlite",
        FRONTEND_URL="http://127.0.0.1:5173,http://localhost:5173",
        COOKIE_SECURE="0",
        PRISM_DEMOS="1",
        GROQ_API_KEY="",
        GEMINI_API_KEY="",
        CODE_RUNNER_URL="",
        YOUTUBE_API_KEY="",
        FIREBASE_API_KEY="",
        FIREBASE_PROJECT_ID="",
        RESUME_PUBLIC_URL="http://127.0.0.1:5173",
    )
    from backend import local_ai

    model = local_ai.model_name() or "qwen2.5:3b"
    os.environ["PRISM_OLLAMA_MODEL"] = model
    print(f"Local tutor: {model} | database: prism-local.sqlite", flush=True)
    command.upgrade(Config("alembic.ini"), "head")
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8765)


if __name__ == "__main__":
    main()
