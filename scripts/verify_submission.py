"""Check local reviewer evidence against files and the FastAPI schema."""
import csv
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.main import app

errors = []


def require(condition, message):
    if not condition:
        errors.append(message)


def check():
    directory = ROOT / "submission"
    info = json.loads((directory / "submission.json").read_text())
    manifest = json.loads((directory / info["manifest"]).read_text())
    for entry in manifest["files"]:
        file = ROOT / entry["path"]
        require(file.is_file() and hashlib.sha256(file.read_bytes()).hexdigest() == entry["sha256"],
                f"Missing or changed evidence {file}")
    with ZipFile(ROOT / info["deck"]) as deck:
        slides = [p for p in deck.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", p)]
        require(len(slides) == 8 and deck.testzip() is None, "Check the sample presentation")
    paths = app.openapi()["paths"]
    with (directory / info["matrix"]).open(newline="") as stream:
        rows = list(csv.DictReader(stream))
    ids = set()
    for row in rows:
        key = row["feature_id"]
        require(key and key not in ids, f"Duplicate or missing ID {key}")
        ids.add(key)
        for field in ("frontend_file", "backend_file", "test_file", "evidence_path"):
            path = row[field]
            if path:
                require((ROOT / path).is_file(), f"{key} missing {path}")
        route = row["api_endpoint"]
        require(not route or route in paths, f"{key} unknown API {route}")
        if row["verification_status"] != "Manual":
            test = ROOT / row["test_file"]
            case = row["test_case_id"]
            require(test.is_file() and case and case in test.read_text(), f"{key} check test name")
    for folder in (ROOT, directory, ROOT / "docs", ROOT / "seo"):
        for file in [*folder.glob("*.md"), *folder.glob("llms*.txt")]:
            for url in re.findall(r"\]\(([^)\s]+)\)", file.read_text()):
                prefix = "https://github.com/sukrut07/prism---ai-learning-bot/blob/main/"
                base = ROOT if url.startswith(prefix) else file.parent
                target = urlsplit(url.removeprefix(prefix))
                if target.scheme or not target.path or target.path.startswith(("/", "{{origin}}")):
                    continue
                require((base / unquote(target.path)).exists(), f"{file.name} broken link {url}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Verified {len(ids)} feature rows against {len(paths)} API paths, local links and {len(manifest['files'])} evidence hashes.")


if __name__ == "__main__":
    check()
