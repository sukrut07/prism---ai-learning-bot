import httpx
from backend import identity
from backend.tests.test_workspace import client, account


def test_firebase_exchange_and_isolation(client, monkeypatch):
    key = "server-key"
    body = {
        "email": "person@example.org",
        "password": "secure-passphrase",
        "action": "login",
    }
    path = "/api/auth/firebase"
    monkeypatch.setenv("FIREBASE_API_KEY", "")
    assert client.post(path, json=body).status_code == 503
    local = account(client)
    private = client.post("/api/notebooks", json={"title": "Local"}).json()["id"]
    monkeypatch.setenv("FIREBASE_API_KEY", key)
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "prism")
    assert key not in client.get("/api/auth/options").text
    calls = []

    def exchange(url, params, json, timeout):
        calls.append(url.split(":")[-1])
        assert (
            params == {"key": key}
            and json["email"] == body["email"]
            and json["password"] == body["password"]
        )
        return httpx.Response(
            200,
            json={"localId": "firebase-uid", "idToken": "provider_token"},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(identity.httpx, "post", exchange)
    monkeypatch.setattr(
        identity,
        "verify_firebase_token",
        lambda *args, **kwargs: {"iss": "incorrect", "sub": "firebase-uid"},
    )
    assert client.post(path, json=body).status_code == 401
    assert client.get("/api/me").json()["name"] == local["name"]

    def verify(token, request, audience):
        assert token == "provider_token" and audience == "prism"
        return {"iss": "https://securetoken.google.com/prism", "sub": "firebase-uid"}

    monkeypatch.setattr(identity, "verify_firebase_token", verify)
    assert client.post(path, json=dict(body, action="register")).status_code == 422
    assert client.post(path, json=body).status_code == 428
    assert client.get("/api/me").json()["name"] == local["name"]
    reply = client.post(path, json=dict(body, action="register", profile={"preferred_name": "Sam", "focus_goal": 40}))
    assert client.get("/api/me").json()["preferred_name"] == "Sam"
    assert (
        reply.status_code == 200
        and "provider_token" not in reply.text
        and body["email"] not in reply.text
    )
    assert client.get("/api/notebooks/" + private).status_code == 404
    client.post("/api/logout")
    assert client.post(path, json=body).json() == reply.json()
    assert calls == ["signInWithPassword", "signInWithPassword", "signUp", "signInWithPassword"]


def test_independent_demos_and_opt_in(client, monkeypatch):
    monkeypatch.setenv("PRISM_DEMOS", "1")
    for name in ["maya", "ira", "leo"]:
        client.post("/api/auth/demo/" + name).raise_for_status()
        assert len(client.get("/api/career").json()["notebooks"]) == 1
    private = client.get("/api/career").json()["notebooks"][0]["id"]
    url = (
        "/api/career/verify/"
        + client.post("/api/career/share?enabled=true").json()["token"]
    )
    assert "Demo profile" in client.get(url).text
    assert "Not assessed" not in client.get(url).text
    client.post(
        "/api/pathway/publish",
        json={"revision": 1, "enabled": True, "experience": True},
    ).raise_for_status()
    page = client.get(url)
    assert "3h 15m" in page.text
    assert all(
        label in page.text
        for label in ["Not assessed", "Needs practice", "Learning experience", "Git"]
    )
    assert (
        "Graph Algorithms" not in page.text
        and "no-store" in page.headers["cache-control"]
    )
    client.post("/api/logout")
    assert client.get(url).status_code == 404
    client.post("/api/auth/demo/leo").raise_for_status()
    assert client.get("/api/notebooks/" + private).status_code == 404
    monkeypatch.setenv("PRISM_DEMOS", "0")
    assert client.post("/api/auth/demo/leo").status_code == 404


def test_registration_profile(client):
    credentials = {"name": "learner", "password": "test-password"}
    profile = {"preferred_name": "  Ada  ", "focus_goal": 35}
    assert client.post("/api/register", json=credentials).status_code == 422
    for invalid in ({"preferred_name": " "}, {"focus_goal": 4}, {"focus_goal": 481}, {"focus_goal": 5.5}):
        assert client.post("/api/register", json=dict(credentials, profile=profile | invalid)).status_code == 422
    assert client.get("/api/me").status_code == 401
    assert client.post("/api/register", json=dict(credentials, profile=profile)).status_code == 201
    client.post("/api/logout")
    assert client.post("/api/login", json=credentials).status_code == 200
    assert client.get("/api/me").json()["preferred_name"] == "Ada"
    assert client.get("/api/dashboard").json()["activity"]["goal"] == 35


def test_session_status_and_rejected_login(client):
    def signed_out():
        status = client.get("/api/session")
        assert status.status_code == 200 and status.json() is None
        assert "no-store" in status.headers["cache-control"]
        assert client.get("/api/me").status_code == 401
        assert client.get("/api/notebooks").status_code == 401

    signed_out()
    credentials = account(client)
    assert client.get("/api/session").json() == {
        "name": credentials["name"], "preferred_name": "Alex",
    }
    token = client.cookies["prism_session"]
    client.post("/api/logout").raise_for_status()
    client.cookies.set("prism_session", token)
    signed_out()
    client.cookies.clear()

    wrong = client.post("/api/login", json={**credentials, "password": "incorrect-password"})
    unknown = client.post("/api/login", json={**credentials, "name": "other"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()
    assert "prism_session" not in client.cookies
    signed_out()
    client.post("/api/login", json=credentials).raise_for_status()
    assert client.get("/api/session").json() == client.get("/api/me").json()
