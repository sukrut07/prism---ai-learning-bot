import json
from backend import local_ai, playgrounds
from backend.tests.test_workspace import account, client


def test_local_plan_draft_and_model_boundary(client, monkeypatch):
    plan = "/api/launchpad/roadmap"
    body = dict(
        revision=0,
        profile=dict(role="Data Analyst", goal="Explore clusters", minutes=40),
    )
    assert client.post(plan, json=body).status_code == 401
    account(client)
    monkeypatch.setenv("PRISM_OLLAMA_MODEL", "")
    assert client.post(plan, json=body).status_code == 503
    experiment = dict(model="KNN", size=6, noise=0.2)
    output = dict(
        steps=["Plot data", "Fit model", "Test predictions"],
        experiment=experiment,
        hypothesis="More noise may increase errors.",
    )

    def reply(messages, structured):
        assert "experiment" in structured["properties"]
        return json.dumps(output), {}

    monkeypatch.setattr(local_ai, "generate", reply)
    assert client.post(plan, json=body).json() == output
    assert client.get("/api/launchpad").json()["revision"] == 0
    body["profile"].update(output)
    client.put("/api/launchpad/profile", json=body).raise_for_status()
    assert client.get("/api/launchpad").json()["profile"]["steps"] == output["steps"]
    assert client.post(plan, json=body).status_code == 409
    book = client.post("/api/notebooks/default").json()["id"]
    path = f"/api/notebooks/{book}/local-model"
    goal = {"prompt": "fit neighbors"}
    assert client.post(path, json=goal).json()["scene"] == "KNN"
    experiment["size"] = 40000
    assert client.post(path, json=goal).status_code == 502
    account(client)
    assert client.post(path, json=goal).status_code == 404


def test_landing_example_matches_training():
    from pathlib import Path

    example = json.loads(
        (Path(__file__).parents[2] / "src/landing/career-map/forest-example.json").read_text()
    )
    result = playgrounds.train(
        "sample", playgrounds.Experiment(**example["config"]), owned=True
    )
    assert result["score"] == example["score"]
    assert [r[2:] for r in result["points"]] == [r[2:] for r in example["points"]]
