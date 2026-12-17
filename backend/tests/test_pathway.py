import base64
import json
import httpx
from backend.tests.test_workspace import client, account
from backend import intelligence, career

root = "/api/pathway"


def test_pathway_demo_gap_and_isolation(client):
    assert client.get(root).status_code == 401
    miss = {"skill": "DSA", "level": 0, "choice": 0}
    demo = client.post(root + "/demo", json={"answers": [miss]}).json()
    assert demo["focus"] == "Python" and "DSA" in demo["reason"]
    assert "answer" not in demo["nodes"]["DSA"]["item"]
    account(client)
    assert client.post(root + "/answer", json=dict(miss, revision=0)).json()["correct"] is False
    assert client.post(root + "/answer", json=dict(miss, revision=0)).status_code == 409
    for level, choice in enumerate([1, 0]):
        client.post(
            root + "/answer", json=dict(revision=level + 1, skill="Python", level=level, choice=choice)
        ).raise_for_status()
    profile = client.get(root).json()
    assert profile["focus"] == "DSA" and profile["nodes"]["Python"]["score"] == 29
    link = "/api/career/verify/" + client.post("/api/career/share?enabled=true").json()["token"]
    assert "29%" not in client.get(link).text
    client.post(root + "/publish", json={"revision": 3, "enabled": True}).raise_for_status()
    assert "29%" in client.get(link).text
    other = account(client)
    assert client.get(root).json()["revision"] == 0
    assert client.post(root + "/publish", json={"revision": 4, "enabled": False}).status_code == 409
    assert other["name"] not in client.get(link).text


def test_github_review_and_defense_provider(client, monkeypatch):
    account(client)
    assert client.post(root + "/review", json={"revision": 0, "repo": "../private"}).status_code == 422
    files = {
        "app.py": "from service import total\nimport os\n\ndef main():\n    return total()\n    print(2)",
        "service.py": "def total():\n    return 1",
    }

    def stream(method, url, **kwargs):
        assert url.startswith("https://api.github.com/repos/prism/demo/git/")
        if "trees/" in url:
            payload = {
                "tree": [
                    dict(path=k, sha=str(i) * 40, type="blob", size=len(v))
                    for i, (k, v) in enumerate(files.items())
                ],
                "sha": "a" * 40,
            }
        else:
            payload = {"content": base64.b64encode(list(files.values())[int(url[-1])].encode()).decode()}
        import contextlib

        return contextlib.nullcontext(httpx.Response(200, json=payload, request=httpx.Request("GET", url)))

    monkeypatch.setattr(intelligence.httpx, "stream", stream)
    client.post(
        root + "/review", json={"revision": 0, "repo": "https://github.com/prism/demo"}
    ).raise_for_status()
    review = client.get(root).json()["review"]
    assert review["edges"] == [[0, 1]] and "questions" not in review
    assert "Unreachable" in str(review["files"]) and "import os" not in review["files"][0]["proposal"]
    assert client.post(root + "/defense", json={"revision": 1, "answers": []}).status_code == 422
    client.post(
        root + "/defense", json={"revision": 1, "answers": ["app.py", "service", "service.py"]}
    ).raise_for_status()
    assert client.get(root).json()["review"]["defense"]["score"] == 100
    link = "/api/career/verify/" + client.post("/api/career/share?enabled=true").json()["token"]
    client.post(root + "/publish", json={"revision": 2, "enabled": True}).raise_for_status()
    assert "prism/demo" in client.get(link).text and "import os" not in client.get(link).text
    account(client)
    assert "review" not in client.get(root).json()
    assert client.post(root + "/defense", json={"revision": 0, "answers": ["x"]}).status_code == 422


def test_project_report_and_schedule(client, monkeypatch):
    account(client)
    monkeypatch.setenv("GROQ_API_KEY", "")
    client.post(
        root + "/project", json={"revision": 0, "topic": "Urban transit", "ai": True}
    ).raise_for_status()
    assert "Local plan" in client.get(root).json()["project"]["origin"]
    client.post(root + "/milestone", json={"revision": 1, "index": 0}).raise_for_status()
    client.post(
        root + "/assess", json={"revision": 2, "text": "I tested 3 edge cases because of the trade-off."}
    ).raise_for_status()
    assert client.get(root).json()["project"]["assessment"]["score"] == 62
    book = client.post(root + "/schedule", json={"revision": 3, "kind": "project"}).json()["book"]
    assert len(client.get("/api/notebooks/" + book + "/learning").json()["tasks"]) == 3
    profile = client.get(root).json()
    answers = [dict(skill=k, level=0, choice=0) for k in profile["route"] + ["Aptitude"]]
    body = dict(
        revision=4,
        answers=answers,
        response="My goal was speed. I tested 2 solutions because of latency.",
        resume="private-name Python",
    )
    client.post(root + "/report", json=body).raise_for_status()
    result = client.get(root).json()["report"]
    assert result["scores"]["Communication"] == 100 and "private-name" not in str(result)
    assert "SQL" in str(result["plan"])
    monkeypatch.setattr(
        career,
        "groq",
        lambda *args: json.dumps(
            dict(
                title="Smart routes",
                components=["Input", "Queue", "Worker"],
                milestones=["Plan", "Measure", "Report"],
            )
        ),
    )
    client.post(root + "/project", json={"revision": 5, "topic": "Transit", "ai": True}).raise_for_status()
    assert client.get(root).json()["project"]["origin"] == "Groq"
    account(client)
    assert client.get("/api/notebooks/" + book).status_code == 404
    assert client.get(root).json()["project"] is None


def test_reading_and_studio_boundary(client, monkeypatch):
    account(client)
    for name in ("Python", "Git", "SQL", "Design"):
        book = client.post(root + "/academy/" + name).json()["book"]
        assert client.post(root + "/academy/" + name).json()["book"] == book
        lessons = client.get("/api/notebooks/" + book + "/learning").json()["path"]["lessons"]
        assert len(lessons) == 3 and isinstance(lessons[0]["questions"][0], str)
    monkeypatch.setenv("GROQ_API_KEY", "")
    request = {"topic": "Review", "book": book, "ai": True}
    response = client.post(root + "/studio", json=request).json()
    assert "local" in response["origin"]
    content = client.get("/api/notebooks/" + response["book"]).json()
    assert {"document", "diagram", "slides", "recall", "source"} <= {r["kind"] for r in content["entries"]}
    account(client)
    assert client.post(root + "/studio", json=request).status_code == 404
    assert client.get("/api/notebooks/" + response["book"]).status_code == 404


def test_debug_does_not_run_programs(client, tmp_path):
    account(client)
    target = tmp_path / "should-not-exist"
    source = f"open({str(target)!r},'w')\nfor a in x:\n    for b in y:\n        pass"
    result = client.post(root + "/debug", json={"code": source}).json()
    assert result["depth"] == 2 and not target.exists()
    assert client.post(root + "/debug", json={"code": "if :"}).json()["findings"]


def test_recovery_uses_new_problem_and_no_prerequisite_shortcut(client):
    miss = dict(skill="DSA", level=0, choice=0)

    def trial(*answers):
        return client.post(root + "/demo", json={"answers": [miss, *answers]}).json()

    plan = trial()
    assert "printer" in plan["nodes"]["DSA"]["item"]["question"]
    assert "answer" not in plan["nodes"]["DSA"]["item"]
    assert (
        trial(dict(skill="Python", level=0, choice=1), dict(skill="Python", level=2, choice=2))["focus"]
        == "Python"
    )
    retry = trial(dict(skill="DSA", level=0, choice=2))
    assert retry["feedback"]["correct"] and retry["nodes"]["DSA"]["checks"] == 1
    assert not retry["nodes"]["DSA"]["recovery"]


def test_local_reading_citations_and_isolation(client, monkeypatch):
    from uuid import uuid4

    def forbidden(*args, **kwargs):
        raise AssertionError("Local reading called a provider")

    monkeypatch.setattr(career, "groq", forbidden)
    path = "/api/career/tutor/reading"
    body = {"question": "What does Dijkstra do?"}
    assert client.post(path, json=body).status_code == 401
    account(client)
    result = client.post(path, json=body).json()
    assert "[1]" in result["answer"] and "Dijkstra" in result["sources"][0]["text"]
    book = client.post("/api/notebooks", json={"title": "Geography"}).json()["id"]
    client.put(
        "/api/notes/" + str(uuid4()),
        json={"title": "Field notes", "book": book, "body": "Glaciers advance here.", "revision": 0},
    ).raise_for_status()
    assert "Glaciers" not in client.post(path, json={**body, "scope": "workspace"}).text
    scoped = {"scope": book, "question": "glaciers"}
    assert "Glaciers advance" in client.post(path, json=scoped).json()["answer"]
    assert not client.post(path, json={**body, "scope": book}).json()["sources"]
    account(client)
    assert client.post(path, json=scoped).status_code == 404
