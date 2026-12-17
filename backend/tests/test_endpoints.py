"""Success and isolation checks for notebook endpoints and external adapters."""
from base64 import b64encode

from backend import integrations, learning, tools
from backend.tests.test_workspace import account, client, notebook


def test_owner_attachment_lifecycle(client):
    path = notebook(client)
    file = {"file": ("notes.txt", b"Refraction bends light.")}
    assert client.get(path + "/board").json()["owner"]
    assert client.post(path + "/extract", files=file).json()["text"] == "Refraction bends light."
    vault = path + "/vault"
    key = client.post(vault, data={"category": "Notes"}, files=file).json()["id"]
    assert client.get(vault).json() == [{"name": "notes.txt", "category": "Notes", "size": 23, "id": key}]
    assert client.delete(vault + "/" + key).is_success
    assert client.delete(vault + "/" + key).status_code == 404
    assert client.get(vault).json() == []
    assert client.delete(path).is_success
    assert client.get(path).status_code == 404


def test_repository_and_copy(client, monkeypatch):
    path = notebook(client)
    body = {"repo": "example/course", "path": "lesson.md"}
    payload = dict(type="file", size=25, encoding="base64", sha="abc",
                   content=b64encode(b"A graph contains vertices.").decode())
    monkeypatch.setattr(integrations, "request_json", lambda *a, **k: payload)
    source = client.post(path + "/github", json=body).json()
    artifacts = path + "/artifacts"
    original = client.post(artifacts, json={"kind": "document", "source": source["id"]}).json()
    copy = artifacts + "/" + original["id"] + "/copy"
    duplicate = client.post(copy).json()
    assert original["id"] != duplicate["id"] and original["content"] == duplicate["content"]
    del payload["sha"]
    assert client.post(path + "/github", json=body).status_code == 502
    monkeypatch.setattr(tools, "request_json", lambda *a, **k: None)
    for query in ("/datasets?q=graph", "/repository?repo=example/course"):
        assert client.get(path + query).status_code == 502
    account(client)
    assert client.post(copy).status_code == 404
    assert client.post(path + "/github", json=body).status_code == 404


def test_challenge_and_role(client, monkeypatch):
    path = notebook(client)
    role = {"role": "Data Analyst", "revision": 0}
    assert client.post("/api/pathway/role", json=role).is_success
    assert client.post("/api/pathway/role", json=role).status_code == 409
    monkeypatch.setattr(learning, "execute", lambda *args: {"accepted": False, "stdout": "private"})
    body = {"language": "Python", "concept": "prim", "code": "pass"}
    result = client.post(path + "/challenge", json=body)
    assert result.json()["content"]["passed"] == 0
    assert "private" not in result.text
    account(client)
    assert client.post(path + "/challenge", json=body).status_code == 404


def test_local_tutor_and_history(client, monkeypatch):
    path = notebook(client) + "/tools"
    query = dict(tool="tutor", prompt="Dijkstra local-only", local=True)
    answer = client.post(path, json=query).json()
    assert answer["kind"] == "reading" and answer["content"]["references"]
    assert client.post(path, json=dict(query, grounded=False)).json()["content"]["readings"]

    def generate(prompt, system):
        assert "local-only" not in prompt
        return {"answer": "Test", "references": [0]}

    monkeypatch.setattr(tools, "generate", generate)
    assert client.post(path, json={"tool": "tutor", "prompt": "Dijkstra"}).is_success
    account(client)
    assert client.post(path, json=query).status_code == 404


def test_config_and_validation_privacy(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "private-example")
    monkeypatch.setenv("GEMINI_MODEL", " ")
    health = client.get("/api/health")
    assert health.json()["database"] and not health.json()["configured"]["gemini"]
    assert "private-example" not in health.text
    response = client.post("/api/register", json={"name": "example", "password": "private-example"})
    assert response.status_code == 422 and "private-example" not in response.text
