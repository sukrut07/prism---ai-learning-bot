from backend.tests.test_workspace import account, client
from backend import lectures


def test_room_boundaries_and_checkpoints(client, monkeypatch):
    c = client
    owner = account(c)
    c.post("/api/classrooms", json={"name": "Calculus"})
    room = c.get("/api/classrooms").json()[0]
    base = "/api/classrooms/" + room["id"]
    question = {"prompt": "Two plus two?", "choices": ["4", "5"], "correct": 0}
    lesson = {"title": "Addition", "url": "https://example.org/math.mp4", "due": "2020-01-01",
              "seconds": 125, "questions": [question, question]}
    assert c.post(base+"/lectures", json={**lesson, "questions": [question]}).status_code == 422
    assert c.post(base+"/lectures", json={**lesson, "url": "file:///x"}).status_code == 422
    key = c.post(base+"/lectures", json=lesson).json()["id"]
    c.post(base+"/assignments", json={"title": "Proof", "due": "2020-01-01", "material": "Write a proof"})
    task = c.get(base+"/board").json()["assignments"][0]["id"]
    path = base+"/lectures/"+key+"/progress"
    def event(action, part=0, **fields):
        return c.post(path, json=dict(action=action, part=part, **fields))
    assert event("start").status_code == 403
    c.cookies.clear()
    account(c)
    assert c.get(base+"/board").status_code == 404
    assert event("start").status_code == 404
    c.post("/api/classrooms/join", json={"code": room["invite"]})
    assert c.post(base+"/lectures", json=lesson).status_code == 403
    assert "correct" not in c.get(base+"/board").text
    clock = [100]
    monkeypatch.setattr(lectures, "time", type("Clock", (), {"time": lambda: clock[0]}))
    assert event("start").is_success
    assert event("watch", position=120).status_code == 409
    assert event("answer", choice=0).status_code == 409
    assert event("start", part=1).status_code == 409
    clock[0] += 180
    assert event("restart").is_success
    assert event("start").is_success
    assert event("watch", position=.5).is_success
    assert event("watch", position=1).status_code == 409
    assert c.get(base+"/board").json()["lectures"][0]["progress"] == {"part": 0, "position": .5}
    for pos in range(10,121,10):
        clock[0] += 10
        assert event("watch", position=pos).is_success
    assert event("answer", choice=0).json()["passed"]
    assert event("answer", choice=0).status_code == 409
    for action in ("restart", "wrong", "right"):
        event("start", 1)
        clock[0] += 5
        assert event("watch", 1, position=125).is_success
        if action == "restart":
            assert event("restart", 1).json()["position"] == 120
        else:
            assert event("answer", 1, choice=int(action == "wrong")).json()["passed"] == (action == "right")
    assert c.post(base+"/assignments/"+task+"/submit", json={"answer": "Private proof"}).is_success
    c.cookies.clear()
    account(c)
    c.post("/api/classrooms/join", json={"code": room["invite"]})
    board = c.get(base+"/board")
    assert "Private proof" not in board.text
    assert board.json()["leaderboard"][0]["points"] == 20
    assert board.json()["leaderboard"][0]["streak"] == 1
    c.cookies.clear()
    c.post("/api/login", json=owner)
    top, overdue = c.get(base+"/board").json()["leaderboard"]
    assert top["work"][task]["text"] == "Private proof" and not top["flags"]
    assert len(overdue["flags"]) == 2
