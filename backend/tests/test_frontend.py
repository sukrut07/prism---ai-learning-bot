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
