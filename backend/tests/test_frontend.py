import pytest
from fastapi.testclient import TestClient

from backend import frontend
from backend.main import app


@pytest.fixture
def site(monkeypatch, tmp_path):
    monkeypatch.setattr(frontend, "DIST", tmp_path)
    (tmp_path / "sample").mkdir()
    for filename in ["index.html", "sample/index.html", "app.html", "llms.txt", "llms-full.txt", "robot.md", "robots.txt", "sitemap.xml"]:
        (tmp_path / filename).write_text(filename, encoding="utf-8")
    with TestClient(app) as client:
        yield client


def test_public_previews_and_redirects(site):
    for path, filename in [("/", "index.html"), ("/sample", "sample/index.html")]:
        response = site.get(path)
        assert response.text == filename
        assert "x-robots-tag" not in response.headers
        assert site.head(path).status_code == 200
    for alias, target in [("/index.html", "/"), ("/sample/", "/sample"), ("/sample/index.html", "/sample")]:
        response = site.get(alias + "?ref=test", follow_redirects=False)
        assert response.status_code == 308
        assert response.headers["location"] == target + "?ref=test"


def test_private_shell_and_api_are_noindex(site):
    for path in ["/app.html", "/workspace", "/login", "/notebooks", "/notebooks/abc/notes", "/local/practice", "/capture"]:
        response = site.get(path + "?book=private")
        assert response.text == "app.html"
        assert response.headers["x-robots-tag"] == "noindex, nofollow"
    assert "noindex" in site.get("/api/health").headers["x-robots-tag"]


def test_crawler_resources_have_correct_mime_and_real_404s(site):
    for name, mime in [("llms.txt", "text/plain"), ("llms-full.txt", "text/plain"), ("robots.txt", "text/plain"),
                       ("robot.md", "text/markdown"), ("sitemap.xml", "application/xml")]:
        response = site.get("/" + name)
        assert response.text == name
        assert response.headers["content-type"].split(";")[0] == mime
    for path in ["/nonsense", "/unknown.js", "/api/missing", "/sample/extra", "/%2e%2e/README.md"]:
        assert site.get(path).status_code == 404


def test_hosted_api_without_storage(site, monkeypatch):
    from backend import db

    monkeypatch.setattr(db, "engine", None)
    assert site.get("/api/notebooks/templates/graphs").status_code == 200
    assert site.get("/api/me").status_code == 401
    assert site.get("/api/health").status_code == 503
    site.cookies.set("prism_session", "unverified")
    assert site.get("/api/me").status_code == 503
    assert site.post("/api/notebooks/demo").status_code == 503


def test_public_courses_omit_assessment_keys_and_private_artifacts(site, monkeypatch):
    from backend import db
    monkeypatch.setattr(db, "engine", None)
    for course, count in (("graphs", 7), ("ml", 4)):
        response = site.get("/api/notebooks/templates/" + course)
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == course and len(data["lessons"]) == count
        assert "artifacts" not in data
        for lesson in data["lessons"]:
            assert "cards" not in lesson
            assert all(isinstance(prompt, str) for prompt in lesson["questions"])
            assert not {"answer", "reason", "hidden_cases"}.intersection(lesson)
    assert site.get("/api/notebooks/templates/unknown").status_code == 404


def test_write_errors_have_consistent_headers_and_retry_delay(site, monkeypatch):
    from collections import defaultdict, deque
    from backend import main
    monkeypatch.setattr(main, "recent", defaultdict(deque))
    for headers, status in [
        ({"Origin": "https://wrong.example.org"}, 403),
        ({"Content-Length": "5100001"}, 413),
        ({"Content-Length": "invalid"}, 400),
    ]:
        response = site.post("/api/login", headers=headers)
        assert response.status_code == status
        assert response.headers["Cache-Control"] == "no-store"
        assert response.headers["X-Content-Type-Options"] == "nosniff"
        assert "noindex" in response.headers["X-Robots-Tag"]
    for _ in range(15):
        assert site.post("/api/login", json={}).status_code == 422
    limited = site.post("/api/login", json={})
    assert limited.status_code == 429
    assert 1 <= int(limited.headers["Retry-After"]) <= 60
    assert limited.headers["Cache-Control"] == "no-store"
