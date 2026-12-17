"""Exercise PRISM's live providers using synthetic data and a disposable database."""

import argparse
import os
from tempfile import TemporaryDirectory
from uuid import uuid4


def check(client, include_configured):
    signup = client.post("/api/register", json={
        "name": "check_" + uuid4().hex, "password": uuid4().hex,
        "profile": {"preferred_name": "Test", "focus_goal": 30},
    })
    signup.raise_for_status()
    book = client.post("/api/notebooks/demo")
    book.raise_for_status()
    root = "/api/notebooks/" + book.json()["id"]
    configured = client.get("/api/health").json()["configured"]
    errors = []

    def probe(name, path, body, validate, provider=None):
        if provider and not (include_configured and configured[provider]):
            reason = "not configured" if not configured[provider] else "requires --configured"
            print(f"SKIP {name} ({reason})")
            return
        try:
            response = client.get(path) if body is None else client.post(path, json=body)
            ok = response.is_success and bool(validate(response.json()))
            print("PASS" if ok else "FAIL", name, response.status_code)
        except Exception as exc:
            # Avoid logging provider URLs, credentials, responses or input.
            print("FAIL", name, type(exc).__name__)
            ok = False
        if not ok:
            errors.append(name)

    probe("GitHub tree", root + "/repository?repo=psf/requests", None, lambda r: r["files"])
    probe("GitHub file", root + "/github", {"repo": "psf/requests", "path": "README.md"},
          lambda r: r["content"]["passages"])
    probe("Hugging Face", root + "/datasets?q=optics", None, lambda r: r[0]["id"])
    probe("Crossref", root + "/tools", {"tool": "papers", "prompt": "optics"},
          lambda r: r["content"]["links"])
    probe("Groq", "/api/career/tutor", {"question": "Explain refraction in one sentence."},
          lambda r: r["answer"].strip(), "groq")
    probe("Gemini", root + "/tools", {"tool": "tutor", "prompt": "Explain Dijkstra briefly."},
          lambda r: r["content"]["answer"].strip() and r["content"]["references"], "gemini")
    probe("YouTube", root + "/videos?topic=optics&language=English&level=beginner", None,
          lambda r: r["links"], "youtube")
    probe("Judge0", root + "/tools", {"tool": "execute", "prompt": "print(6 * 7)"},
          lambda r: r["content"]["accepted"] and r["content"]["stdout"].strip() == "42", "runner")
    print("SKIP Firebase (requires a real sign-in)")
    return int(bool(errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--configured", action="store_true", help="Also use configured providers and quota")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        os.environ.update(DATABASE_URL=f"sqlite:///{temp}/providers.sqlite", COOKIE_SECURE="0")
        from backend.db import engine, meta
        from backend.main import app
        from fastapi.testclient import TestClient

        meta.create_all(engine)
        try:
            with TestClient(app) as client:
                return check(client, args.configured)
        finally:
            engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())
