from io import BytesIO
from zipfile import ZipFile
from pypdf import PdfReader
from backend.tests.test_workspace import client, account
from backend import career, intelligence

root = "/api/launchpad"


def test_launchpad_end_to_end(client, monkeypatch):
    c = client
    assert c.get(root).status_code == 401
    user = account(c)

    def model():
        result = c.get(root)
        result.raise_for_status()
        return result.json()

    def send(path, **kwargs):
        result = c.post(root + path, json=dict(revision=model()["revision"], **kwargs))
        result.raise_for_status()
        return result

    assert model()["data"]["skills"] == []
    c.post("/api/notebooks/demo").raise_for_status()
    assert model()["data"]["skills"] == []
    book = c.post("/api/pathway/academy/Python").json()["book"]
    url = f"/api/notebooks/{book}/learning"
    state = c.get(url).json()
    lesson = state["path"]["lessons"][0]["id"]
    for action in [
        dict(action="review", concept=lesson),
        dict(action="focus", answer=600, key="one"),
        dict(action="focus", answer=600, key="two"),
    ]:
        state = c.patch(url, json=dict(revision=state["revision"], **action)).json()
    assert model()["data"]["skills"][0]["lessons"] == 1
    assert model()["data"]["skills"][0]["score"] == 0
    assert model()["data"]["seconds"] < 610
    task = send("/assessment", skill="Python").json()
    assert not {"key", "answer", "order", "correct"}.intersection(task)
    assert send("/submit", id=task["id"], choice=task["options"].index("2")).json()[
        "correct"
    ]
    assert send("/assessment", skill="Python").json()["level"] == 1

    def fake_runner(code, lang, stdin):
        return {
            "accepted": True,
            "stdout": str(
                sum(n for n in map(int, stdin.split()) if n > 0 and n % 2 == 0)
            ),
        }

    monkeypatch.setattr(career, "execute", fake_runner)
    for _ in range(2):
        c.post(
            "/api/career/grade/loops", json=dict(language="Python", code="fixture")
        ).raise_for_status()
    assert model()["data"]["labs"] == 1
    p = model()["profile"]
    p.update(
        contact="SECRET CONTACT",
        bio="<script>unsafe</script>",
        job="Python SQL",
        projects=[dict(title="Example", repo="https://evil.test")],
    )
    assert (
        c.put(
            root + "/profile", json=dict(revision=model()["revision"], profile=p)
        ).status_code
        == 422
    )
    p["projects"][0].update(
        repo="https://github.com/prism/demo",
        stack="Python",
        architecture="private detail",
    )
    rev = model()["revision"]
    c.put(root + "/profile", json=dict(revision=rev, profile=p)).raise_for_status()
    assert (
        c.put(root + "/profile", json=dict(revision=rev, profile=p)).status_code == 409
    )
    assert "SQL" in model()["report"]["gaps"]
    monkeypatch.setenv("GROQ_API_KEY", "")
    assert "unavailable" in send("/coach", project=0, provider="groq").json()["source"]
    monkeypatch.setattr(
        intelligence,
        "review",
        lambda repo: dict(
            repo=repo,
            sha="a" * 40,
            questions=[dict(question="Which file?", answer="secret.py")],
        ),
    )
    c.post(
        "/api/pathway/review",
        json=dict(repo="prism/demo", revision=model()["revision"]),
    ).raise_for_status()
    c.post(
        "/api/pathway/defense",
        json=dict(answers=["secret.py"], revision=model()["revision"]),
    ).raise_for_status()
    assert model()["defenses"]["prism/demo"]["score"] == 100
    assert "secret.py" not in str(model())
    send(
        "/resume",
        name="Alex & Pat",
        style="Academic CV",
        sections=[dict(title="Education", text=r"100% \input{x}")],
    )
    key = model()["versions"][0]["id"]
    path = root + "/resume/" + key + "/"
    assert len(PdfReader(BytesIO(c.get(path + "pdf").content)).pages) == 1
    tex = c.get(path + "tex").content
    assert b"\\input{" not in tex and b"100\\%" in tex
    assert ZipFile(BytesIO(c.get(path + "zip").content)).read("main.tex") == tex
    audience = dict(fields=["bio"], projects=[0], skills=["Python"], resume=key)
    preview = send("/preview", **audience)
    assert "&lt;script&gt;" in preview.text
    token = send(
        "/publish",
        approved=True,
        preview_id=preview.headers["x-preview-id"],
        **audience,
    ).json()["token"]
    public = root + "/verify/" + token
    page = c.get(public).text
    assert "loops" in page and "100%" in page and "Example" in page
    for secret in ("secret.py", "private detail", "SECRET CONTACT", "<script>"):
        assert secret not in page
    assert c.get(public + "/resume").content.startswith(b"%PDF")
    account(c)
    assert not model()["data"]["skills"]
    assert c.get(path + "pdf").status_code == 404
    c.delete(root + "/publish").raise_for_status()
    assert c.get(public).status_code == 200
    c.post("/api/login", json=user).raise_for_status()
    c.delete(root + "/publish").raise_for_status()
    assert c.get(public).status_code == c.get(public + "/resume").status_code == 404


def test_coding_time_and_multiple_select(client, monkeypatch):
    import time

    user = account(client)
    now = int(time.time())
    body = dict(
        username=user["name"],
        intervals=[
            dict(started=now - 90, ended=now - 30, subject="Python"),
            dict(started=now - 60, ended=now, subject="DSA"),
        ],
    )
    for _ in range(2):
        client.post(root + "/coding", json=body).raise_for_status()
    data = client.get(root).json()["data"]
    assert data["coding"] == data["seconds"] == 90
    assert all(s["score"] == 0 for s in data["skills"])
    task = client.post(
        root + "/assessment", json=dict(revision=0, skill="Python", applied=True)
    ).json()
    choices = [task["options"].index(item) for item in ["a.copy()", "a[:]"]]
    result = client.post(
        root + "/submit", json=dict(revision=1, id=task["id"], selected=choices)
    )
    assert result.json()["correct"]
    assert client.get(root).json()["data"]["skills"][0]["parts"] == {"practical": 100}
    account(client)
    assert client.post(root + "/coding", json=body).status_code == 403


def test_consent_expiry_and_legacy_link(client, monkeypatch):
    from backend.launchpad import routes as launchpad
    from types import SimpleNamespace
    import time

    account(client)
    monkeypatch.setenv("RESUME_PUBLIC_URL", "https://example.org")
    legacy = (
        "/api/career/verify/"
        + client.post("/api/career/share?enabled=true").json()["token"]
    )
    private = dict(
        revision=0, profile=dict(name="Private learner", contact="PRIVATE NUMBER")
    )
    client.put(root + "/profile", json=private).raise_for_status()
    audience = dict(revision=1, fields=["name"], expires=1)
    page = client.post(root + "/preview", json=audience)
    audience.update(approved=True, preview_id=page.headers["x-preview-id"])
    assert (
        client.post(
            root + "/publish", json={**audience, "fields": ["contact"]}
        ).status_code
        == 409
    )
    token = client.post(root + "/publish", json=audience).json()["token"]
    public = root + "/verify/" + token
    assert "Private learner" not in client.get(legacy).text
    doc = dict(
        name="Alex",
        style="Academic CV",
        qr=True,
        revision=2,
        sections=[dict(title="Math", text="Statistics")],
    )
    client.post(root + "/resume", json=doc).raise_for_status()
    version = client.get(root).json()["versions"][0]
    assert version["verify"].endswith(token)
    assert client.get(root + "/resume/" + version["id"] + "/pdf").content.startswith(
        b"%PDF"
    )
    client.put(
        root + "/profile", json=dict(revision=3, profile=dict(name="Changed"))
    ).raise_for_status()
    assert (
        "Private learner" in client.get(public).text
        and "PRIVATE NUMBER" not in client.get(public).text
    )
    monkeypatch.setattr(
        launchpad, "time", SimpleNamespace(time=lambda: time.time() + 90000)
    )
    assert client.get(public).status_code == 404
    assert client.get(legacy).status_code == 200


def test_demo_and_invalid_resume(client, monkeypatch):
    monkeypatch.setenv("PRISM_DEMOS", "1")
    client.post("/api/auth/demo/maya").raise_for_status()
    model = client.get(root).json()
    assert model["demo"]
    assert (
        client.post(
            root + "/publish", json=dict(revision=model["revision"], approved=True)
        ).status_code
        == 403
    )
    account(client)
    assert not client.get(root).json()["data"]["skills"]
    invalid = dict(
        name="Sam",
        style="Academic CV",
        revision=0,
        sections=[dict(title="Text", text="invalid\x00")],
    )
    assert client.post(root + "/resume", json=invalid).status_code == 422
    assert client.get(root).json()["versions"] == []


def test_failed_tex_falls_back(client, monkeypatch):
    from backend.launchpad import tex as launch_tex

    account(client)
    monkeypatch.setattr(launch_tex, "render", lambda source: None)
    result = client.post(
        root + "/resume",
        json=dict(
            name="Sam",
            style="Academic CV",
            revision=0,
            sections=[dict(title="Education", text="Math & statistics")],
        ),
    )
    assert "text PDF" in result.json()["message"]
    version = client.get(root).json()["versions"][0]
    assert version["renderer"] == "Text PDF"
    for fmt in ("pdf", "tex", "zip"):
        assert (
            client.get(root + "/resume/" + version["id"] + "/" + fmt).status_code == 200
        )
