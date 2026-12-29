from io import BytesIO
from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from pptx import Presentation
from docx import Document
from backend.db import meta, database
from backend.main import app, recent
from backend.practice import mastery
from backend import tools

@pytest.fixture
def client(tmp_path):
    engine=create_engine("sqlite:///"+str(tmp_path/"test.sqlite"),connect_args={"check_same_thread":False})
    meta.create_all(engine)
    def session():
        with Session(engine) as db:
            yield db
    app.dependency_overrides[database]=session
    recent.clear()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    engine.dispose()

def account(c):
    body={"name":"u"+uuid4().hex[:8],"password":"sample-test-account"}
    assert c.post("/api/register",json=dict(body, profile={"preferred_name":"Alex","focus_goal":50})).status_code==201
    return body

def notebook(c):
    account(c)
    b=c.post("/api/notebooks/demo")
    assert b.status_code==200,b.text
    return "/api/notebooks/"+b.json()["id"]

def test_auth_and_ownership(client):
    c=client
    assert c.get("/api/notebooks").status_code==401
    u=account(c)
    b=c.post("/api/notebooks",json={"title":"Private optics"}).json()["id"]
    assert c.post("/api/logout").is_success
    assert c.post("/api/login",json=u).is_success
    account(c)
    p="/api/notebooks/"+b
    assert c.get(p).status_code==404
    assert c.post(p+"/tools",json={"tool":"math","prompt":"2+2"}).status_code==404
    assert c.delete(p).status_code==404

def test_sources_migration_and_export(client):
    c=client
    p=notebook(c)
    src=c.post(p+"/sources",files={"file":("waves.txt",b"Refraction bends light at a boundary.")}).json()
    assert src["content"]["passages"][0]["text"].startswith("Refraction")
    assert c.post(p+"/sources",files={"file":("broken.pdf",b"bad")}).status_code==422
    assert c.post(p+"/sources",files={"file":("bad.exe",b"bad")}).status_code==415
    legacy={"id":"wave","title":"Wave","cards":[["Period","Time per cycle"]],"ratings":{"0":"again"}}
    assert c.post(p+"/import",json=legacy).json()==c.post(p+"/import",json=legacy).json()
    for kind in ("slides","document","diagram"):
        item=c.post(p+"/artifacts",json={"kind":kind,"source":src["id"]}).json()
        url=p+"/artifacts/"+item["id"]
        body={"title":"Revision","sections":[{"heading":"Refraction","text":"Light bends"}],"revision":1}
        assert c.put(url,json=body).is_success
        assert c.put(url,json=body).status_code==409
        data=c.get(url+"/export").content
        if kind=="slides":
            assert Presentation(BytesIO(data)).slides[0].shapes.title.text=="Refraction"
        if kind=="document":
            assert Document(BytesIO(data)).paragraphs[-1].text=="Light bends"
        if kind=="diagram":
            assert b"<svg" in data and b"Refraction" in data
    assert len([e for e in c.get(p).json()["entries"] if e["kind"]=="recall" and not e["content"].get("seed")])==1

def test_retrieval_and_provider_failures(client,monkeypatch):
    c=client
    p=notebook(c)
    def ask(tool,prompt,**kw):
        return c.post(p+"/tools",json={"tool":tool,"prompt":prompt,**kw})
    refs=ask("passages","Dijkstra").json()["content"]["references"]
    assert refs[0]["location"]=="Page 2" and "Dijkstra" in refs[0]["text"]
    for var in ["GEMINI_API_KEY","YOUTUBE_API_KEY","CODE_RUNNER_URL"]:
        monkeypatch.delenv(var,raising=False)
    assert ask("tutor","Dijkstra").status_code==503
    assert ask("videos","Dijkstra").status_code==503
    assert ask("execute","print(1)").status_code==503
    monkeypatch.setattr(tools,"generate",lambda *args:{"answer":"example","references":[5]})
    assert ask("tutor","Dijkstra").status_code==502
    monkeypatch.setattr(tools,"generate",lambda *args:{"answer":"example","references":[0]})
    assert ask("tutor","Dijkstra").json()["content"]["references"][0]["source"]==refs[0]["source"]
    monkeypatch.setattr(tools,"generate",lambda *args:{"tasks":["Read source","Solve exercise"]})
    assert len(ask("roadmap","Study optics",days=2).json()["content"]["sections"])==2

def test_computation_and_learning(client):
    c=client
    p=notebook(c)
    def ask(tool,prompt):
        return c.post(p+"/tools",json={"tool":tool,"prompt":prompt})
    assert ask("math","sqrt(9) + 2**3").json()["content"]["answer"].endswith("11")
    assert ask("math","1/0").status_code==422
    assert ask("dataset","A,B\n2,1\n4,\n4,").json()["content"]["duplicates"]==1
    assert "Line 1" in ask("diagnostics","def bad(:").json()["content"]["answer"]
    q=c.post(p+"/practice").json()
    bad=c.post(p+"/practice/"+q["id"],json={"answer":99}).json()["content"]
    assert not bad["correct"] and bad["mastery"]==mastery([False])
    assert c.post(p+"/practice/"+q["id"],json={"answer":99}).status_code==409
    follow=c.post(p+"/practice").json()
    assert follow["title"]=="Path weights"
    assert c.post(p+"/practice/"+follow["id"],json={"answer":sum(follow["content"]["edges"][:2])}).json()["content"]["correct"]

def test_canvas_validates_registry_and_persists_atomic_results(client, monkeypatch):
    from backend import canvas
    p=notebook(client)
    def response(names):
        return {"candidates":[{"content":{"parts":[{"functionCall":{"name":name,"args":{"topic":"2+3"}}} for name in names]}}]}
    monkeypatch.setattr(canvas,"videos",lambda query:{"links":[]})
    monkeypatch.setattr(canvas,"gemini",lambda payload:response(["math","videos"]))
    r=client.post(p+"/canvas",json={"prompt":"Compute and find videos"})
    assert r.is_success and len(r.json()["content"]["outputs"])==2
    monkeypatch.setattr(canvas,"gemini",lambda payload:response(["math","lab"]))
    assert client.post(p+"/canvas",json={"prompt":"Invalid tool"}).status_code==502
    assert len([e for e in client.get(p).json()["entries"] if e["kind"]=="math"])==1

def test_benchmark_rejects_wrong_answer_and_migration_schedules_review(client,monkeypatch):
    from backend import benchmark
    p=notebook(client)
    monkeypatch.setattr(benchmark,"execute",lambda code,*_:{"accepted":True,"stdout":code,"time":"0.03","memory":123})
    b={"language":"C++","original":"3","proposed":"4","cases":[{"stdin":"1 2","expected":"3"}]}
    r=client.post(p+"/benchmark",json=b).json()["content"]
    assert len(r["trials"])==2 and not r["trials"][-1]["passed"]
    b["proposed"]="3"
    assert len(client.post(p+"/benchmark",json=b).json()["content"]["trials"])==6
    key=client.post(p+"/import",json={"id":"x","title":"Notes","cards":[["Test","Answer"]]}).json()["id"]
    args={"index":0,"revision":1,"rating":"learned"}
    assert client.post(p+"/recall/"+key,json=args).json()["due"]>0
    assert client.post(p+"/recall/"+key,json=args).status_code==409

def test_single_use_capture_and_expiry(client):
    p=notebook(client)
    token=client.post(p+"/capture").json()["token"]
    client.post("/api/logout")
    data={"token":token}
    files={"file":("phone.txt",b"Path weights are additive.")}
    assert client.post("/api/capture",data=data,files=files).is_success
    assert client.post("/api/capture",data=data,files=files).status_code==410
    assert client.post("/api/capture",data={"token":"invalid"},files=files).status_code==410

def test_worker_commits_result_once_and_handles_failure(client,monkeypatch):
    from backend import worker
    from backend.db import database
    p=notebook(client)
    monkeypatch.setenv("GEMINI_API_KEY","test-only")
    monkeypatch.setenv("GEMINI_MODEL","test-only")
    data={"prompt":"A test prompt","request_id":str(uuid4())}
    j=client.post(p+"/jobs",json=data).json()["id"]
    assert client.post(p+"/jobs",json=data).json()["id"]==j
    gen=app.dependency_overrides[database]()
    session=next(gen)
    bind=session.get_bind()
    gen.close()
    def result(book,body,db):
        from backend.notebooks import entry
        return entry(db,book,"canvas","Test result",{"outputs":[]})
    monkeypatch.setattr(worker,"build_canvas",result)
    assert worker.work_once(bind)
    assert not worker.work_once(bind)
    events = client.get(p+"/jobs/"+j+"/events")
    assert events.headers["content-type"].startswith("text/event-stream")
    assert '"state": "completed"' in events.text
    assert len([e for e in client.get(p).json()["entries"] if e["kind"]=="canvas"])==1
    data["request_id"]=str(uuid4())
    key=client.post(p+"/jobs",json=data).json()["id"]
    assert client.delete(p+"/jobs/"+key).json()["state"]=="cancelled"
    assert not worker.work_once(bind)
    data["request_id"]=str(uuid4())
    key=client.post(p+"/jobs",json=data).json()["id"]
    def broken(*args):
        raise ValueError()
    monkeypatch.setattr(worker,"build_canvas",broken)
    assert worker.work_once(bind)
    assert client.delete(p+"/jobs/"+key).json()["state"]=="failed"

def test_private_dashboard_notes(client):
    key=str(uuid4())
    path="/api/notes/"+key
    assert client.get("/api/notes").status_code==401
    account(client)
    draft={"title":"Lecture","body":"remember","revision":0}
    first=client.put(path,json=draft).json()
    assert first["revision"]==1 and client.put(path,json=draft).json()==first
    assert client.put(path,json={**draft,"body":"updated","revision":1}).is_success
    assert client.put(path,json={**draft,"revision":1}).status_code==409
    account(client)
    assert client.get("/api/notes").json()==[]
    assert client.put(path,json={**draft,"revision":2}).status_code==409

def test_classes_members_and_meeting_permissions(client):
    host=account(client)
    room=client.post('/api/classrooms',json={'name':'Revision club'}).json()['id']
    own=client.get('/api/classrooms').json()[0]
    assert own['host'] and own['invite']
    url='/api/classrooms/'+room+'/meeting'
    assert client.put(url,json={'meet':'https://example.org'}).status_code==422
    meeting='https://meet.google.com/abc-defg-hij'
    assert client.put(url,json={'meet':meeting}).is_success
    account(client)
    assert client.get('/api/classrooms').json()==[]
    assert client.post('/api/classrooms/join',json={'code':own['invite']}).is_success
    joined=client.get('/api/classrooms').json()[0]
    assert joined['meet']==meeting and not joined['invite'] and not joined['host']
    assert client.put(url,json={'meet':''}).status_code==404

def test_dashboard_desk_plan_and_pdf(client):
    from pypdf import PdfReader
    account(client)
    b=client.post('/api/notebooks/default').json()['id']
    assert client.post('/api/notebooks/default').json()['id']==b
    base='/api/notebooks/'+b
    plan=client.post(base+'/study-plan',json={'goal':'Graphs','topics':'Nodes\nEdges','days':4}).json()
    assert len(plan['content']['sections'])==4 and 'Edges' in plan['content']['sections'][-1]['text']
    source=client.post(base+'/sources',files={'file':('test.txt',b'A graph contains vertices.')}).json()
    path=base+'/sources/'+source['id']+'/pdf'
    assert 'A graph contains vertices' in PdfReader(BytesIO(client.get(path).content)).pages[0].extract_text()
    account(client)
    assert client.get(path).status_code==404


def test_sample_evidence_and_reset(client):
    c = client
    preview = c.get("/api/notebooks/templates/graphs").json()
    assert len(preview["lessons"]) == 7
    assert all(isinstance(q, str) for l in preview["lessons"] for q in l["questions"])
    p = notebook(c)
    assert "/api/notebooks/"+c.post("/api/notebooks/demo").json()["id"] == p
    entries = c.get(p).json()["entries"]
    deck = next(r for r in entries if r["kind"]=="slides")
    assert len(Presentation(BytesIO(c.get(p+"/artifacts/"+deck["id"]+"/export").content)).slides)==8
    assert len(next(r for r in entries if r["kind"]=="recall")["content"]["cards"])==20
    url = p+"/learning"
    data = {"revision":1,"action":"open","tab":"Check","concept":"dijkstra"}
    assert c.patch(url,json=data).is_success
    assert c.get(url).json()["resume"]["concept"]=="dijkstra"
    data.update(revision=2,action="check",answer=10)
    assert c.patch(url,json=data).json()["recommendation"]["next"]=="paths"
    assert c.patch(url,json=data).status_code==409
    assert c.get("/api/dashboard").json()["metrics"]["checks"]==0
    copy = "/api/notebooks/"+c.post(p+"/duplicate").json()["id"]
    assert "history" not in c.get(copy+"/learning").json()
    data.update(revision=1,answer=7)
    assert c.patch(copy+"/learning",json=data).json()["results"]["dijkstra"]["correct"]
    data.update(revision=2,answer=5)
    assert c.patch(copy+"/learning",json=data).json()["results"]["dijkstra"]["met"]
    c.patch(url, json=dict(revision=3, action="save", key="studio-lecture", value="notes")).raise_for_status()
    c.post(p + "/final", json=dict(revision=4, answers=[0] * 7)).raise_for_status()
    reset = c.patch(url, json={"revision": 5, "action": "reset"}).json()
    assert "final" not in reset and reset["saved"]["studio-lecture"] == "notes"
    desk=c.get("/api/dashboard").json()
    assert desk["metrics"]["correct"]==2 and len(desk["books"])==2
    account(c)
    assert c.get(url).status_code==404
    assert c.patch(url,json=data).status_code==404
    assert c.post(p+"/duplicate").status_code==404
    assert c.get("/api/dashboard").json()["books"]==[]


def test_invalid_prerequisites():
    from backend.academy import Template, graphs
    for bad in ["absent","prim"]:
        definition=graphs.model_dump()
        definition["lessons"][0]["requires"]=[bad]
        with pytest.raises(ValueError):
            Template.model_validate(definition)


def test_real_video_fields_cache_and_failures(client,monkeypatch):
    p=notebook(client)
    query=p+"/videos?topic=Graphs&language=English&level=Beginner"
    monkeypatch.delenv("YOUTUBE_API_KEY",raising=False)
    assert client.get(query).status_code==503
    monkeypatch.setenv("YOUTUBE_API_KEY","fixture")
    tools.video_page.cache_clear()
    calls=[]
    def provider(method,url,params):
        calls.append(url)
        if url.endswith("/search"):
            return {"items":[{"id":{"videoId":"CmIQ29cUGiE"}}]}
        return {"items":[{"id":"CmIQ29cUGiE","snippet":{"title":"Graphs","description":"Example",
            "channelTitle":"Example channel","publishedAt":"2025-01-01","thumbnails":{"default":{"url":"https://example.com"}}},
            "contentDetails":{"duration":"PT10M"},"status":{"embeddable":False}}]}
    monkeypatch.setattr(tools,"request_json",provider)
    assert not client.get(query).json()["links"][0]["embeddable"]
    assert client.get(query).json()["links"][0]["duration"]=="PT10M" and len(calls)==2
    monkeypatch.undo()
    monkeypatch.setenv("YOUTUBE_API_KEY","fixture")
    import httpx
    monkeypatch.setattr(tools.httpx,"request",lambda *a,**k:httpx.Response(403,request=httpx.Request("GET","https://example.com")))
    assert "quota" in client.get(query+"&page=more").json()["detail"]
    tools.video_page.cache_clear()


def test_new_desk_plans_and_assignments(client):
    c=client
    account(c)
    assert c.get("/api/dashboard").json()["books"]==[]
    plan=c.post("/api/plans",json={"topic":"Java","goal":"Learn","minutes":30,"days":5}).json()
    url="/api/notebooks/"+plan["id"]+"/learning"
    path=c.get(url).json()["path"]
    assert len(path["lessons"])==5 and path["lessons"][1]["requires"]==["0"]
    assert c.patch(url,json={"action":"review","revision":1,"concept":"1"}).is_success
    assert c.get("/api/dashboard").json()["metrics"]["reviewed"]==1
    room=c.post("/api/classrooms",json={"name":"Graphs"}).json()["id"]
    assignment={"title":"Study","due":"2027-01-14","material":"Read chapter one"}
    assert c.post("/api/classrooms/"+room+"/assignments",json=assignment).is_success
    assert c.get("/api/dashboard").json()["assignments"][0]["title"]=="Study"
    account(c)
    assert c.post("/api/classrooms/"+room+"/assignments",json=assignment).status_code==404
    assert not c.get("/api/dashboard").json()["assignments"]


def test_partial_canvas_preserves_valid_results(client,monkeypatch):
    from backend import canvas
    p=notebook(client)
    calls=[{"functionCall":{"name":name,"args":{"topic":"2+3"}}} for name in ["math","interactive"]]
    monkeypatch.setattr(canvas,"gemini",lambda payload:{"candidates":[{"content":{"parts":calls}}]})
    monkeypatch.setattr(canvas,"generate",lambda *_:{"blocks":[{"type":"invalid"}]})
    result=client.post(p+"/canvas",json={"prompt":"Two tasks"}).json()["content"]
    assert len(result["outputs"])==1 and result["failures"][0]["tool"]=="interactive"
    monkeypatch.setattr(canvas,"generate",lambda *_:{"blocks":[{"type":"simulation","algorithm":"Prim"}]})
    result=client.post(p+"/canvas",json={"prompt":"Two tasks"}).json()["content"]
    assert len(result["outputs"])==2 and not result["failures"]


def test_replan_keeps_completed_tasks_and_learning_state(client):
    account(client)
    plan=client.post("/api/plans",json={"topic":"Java","goal":"first","days":4,"minutes":25}).json()
    path="/api/notebooks/"+plan["id"]
    client.patch(path+"/learning",json={"revision":1,"action":"review","concept":"0"}).raise_for_status()
    updated=client.post(path+"/replan",json={"revision":2,"goal":"new goal"})
    updated.raise_for_status()
    lessons=updated.json()["path"]["lessons"]
    assert "first" in lessons[0]["objective"] and "new goal" in lessons[1]["objective"]
    assert client.post(path+"/replan",json={"revision":2,"goal":"stale"}).status_code==409


def test_recovery_and_secondary_template(client):
    p=notebook(client)
    def check(key,revision,answer):
        r=client.patch(p+"/learning",json={"action":"check","concept":key,"revision":revision,"answer":answer})
        r.raise_for_status()
        return r.json()["recommendation"]
    assert check("dijkstra",1,10)["next"]=="paths"
    assert check("paths",2,7)["next"]=="dijkstra"
    assert check("dijkstra",3,5)["question"]==2
    sample=client.post("/api/notebooks/demo?template=ml").json()
    p="/api/notebooks/"+sample["id"]
    assert check("regression",1,11)["correct"]
    assert len(client.get(p+"/learning").json()["path"]["lessons"])==4


def test_search_is_scoped_and_private_note_link_is_validated(client):
    p=notebook(client)
    key=str(uuid4())
    note={"title":"Unique title","tags":"uniquetag","body":"private","revision":0,"book":p.split("/")[-1]}
    assert client.put("/api/notes/"+key,json=note).is_success
    assert client.get("/api/search?q=uniquetag").json()[0]["id"]==key
    assert client.get("/api/search?q=Dijkstra").json()
    account(client)
    assert client.get("/api/search?q=uniquetag").json()==[]
    assert client.get("/api/search?q=Dijkstra").json()==[]
    assert client.put("/api/notes/"+str(uuid4()),json=note).status_code==404


def test_streak_gaps_duplicates_and_calendar_boundaries():
    from datetime import date
    from backend.activity import streak, local_zone

    days = [date(2026, 12, 30), date(2026, 12, 31), date(2027, 1, 1)]
    assert streak([], days[0]) == {"current": 0, "best": 0}
    assert streak(days + days, days[-1]) == {"current": 3, "best": 3}
    assert streak(days, date(2027, 1, 3)) == {"current": 0, "best": 3}
    assert streak(days + [date(2027, 1, 3)], date(2027, 1, 3)) == {"current": 1, "best": 3}
    assert local_zone("invalid/zone").key == "UTC"


def test_personal_activity_goal_and_task_lifecycle(client):
    c = client
    c.headers["X-Time-Zone"] = "Asia/Kolkata"
    credentials = account(c)
    assert c.post("/api/login", json=credentials).is_success
    assert c.get("/api/me").is_success
    initial = c.get("/api/dashboard").json()["activity"]
    assert initial["visits"] == [initial["today"]]
    assert initial["streak"] == {"current": 1, "best": 1}
    assert c.put("/api/dashboard/goal", json={"minutes": 0}).status_code == 422
    assert c.put("/api/dashboard/goal", json={"minutes": 30}).is_success
    book = c.post("/api/notebooks/default").json()["id"]
    url = f"/api/notebooks/{book}/learning"

    def act(revision, action, **fields):
        response = c.patch(url, json=dict(revision=revision, action=action, **fields))
        assert response.is_success, response.text
        return response.json()

    task = act(0, "task", key="2027-01-01", value="Read", tab="Study")["tasks"][0]["id"]
    act(1, "edit-task", key=task, value="Read chapter", tab="Assignment", due="2027-01-02")
    act(2, "done", key=task)
    act(3, "focus", key="one", answer=120)
    act(4, "focus", key="one", answer=120)
    desk = c.get("/api/dashboard").json()["activity"]
    assert desk["tasks"][0]["due"] == "2027-01-02"
    assert desk["goal"] == 30
    day = desk["days"][desk["today"]]
    assert day["completed"] == 1 and day["seconds"] == 120 and day["sessions"] == 1
    assert c.patch(url, json=dict(revision=2, action="done", key=task)).status_code == 409
    act(5, "archive")
    hidden = c.get("/api/dashboard").json()["activity"]
    assert hidden["days"] == {} and hidden["tasks"] == []
    act(6, "archive")
    act(7, "done", key=task)
    assert c.get("/api/dashboard").json()["activity"]["days"][desk["today"]]["completed"] == 0
    act(8, "delete-task", key=task)
    assert not c.get("/api/dashboard").json()["activity"]["tasks"]
    account(c)
    other = c.get("/api/dashboard").json()["activity"]
    assert other["days"] == {} and other["goal"] == 50
    assert c.patch(url, json=dict(revision=9, action="delete-task", key=task)).status_code == 404


def test_notebook_membership_permissions_and_revocation(client):
    c = client
    owner = account(c)
    book = c.post("/api/notebooks", json={"title": "Optics"}).json()["id"]
    path = "/api/notebooks/" + book
    join = "/api/notebooks/join"
    assert c.get(path + "/members").json() == {"code": None, "members": []}
    source = c.post(path + "/sources", files={"file": ("waves.txt", b"Study refraction.")}).json()
    c.post(path + "/artifacts", json={"source": source["id"], "kind": "document"}).raise_for_status()
    c.patch(path + "/learning", json=dict(action="task", key="2026-12-20", tab="Study",
                                           value="Private task", revision=0)).raise_for_status()
    c.post(path + "/tools", json={"tool": "math", "prompt": "2+2"}).raise_for_status()
    old = c.post(path + "/invite").json()["code"]
    code = c.post(path + "/invite").json()["code"]
    assert c.post(join, json={"code": code}).json() == {"id": book, "shared": False}
    c.post("/api/logout")
    assert c.post(join, json={"code": code}).status_code == 401

    viewer = account(c)
    assert c.get(path + "/shared").status_code == 404
    assert c.post(join, json={"code": old}).status_code == 404
    for token in (code.lower()[:4] + "-" + code[4:], code):
        assert c.post(join, json={"code": token}).json() == {"id": book, "shared": True}
    shared = c.get(path + "/shared").json()
    assert shared["owner"] == owner["name"]
    assert {m["kind"] for m in shared["materials"]} == {"source", "document"}
    assert "Study refraction." in str(shared) and "Private task" not in str(shared)
    assert c.get("/api/notebooks").json() == c.get("/api/dashboard").json()["sharedBooks"]
    assert not c.get("/api/dashboard").json()["books"]
    for suffix in ("", "/learning", "/members"):
        assert c.get(path + suffix).status_code == 404
    assert c.post(path + "/invite").status_code == 404
    assert c.delete(path + "/invite").status_code == 404
    assert c.delete(path).status_code == 404
    assert c.post(path + "/sources", files={"file": ("test.txt", b"Edit")}).status_code == 404

    c.post("/api/login", json=owner).raise_for_status()
    roster = c.get(path + "/members").json()
    assert len(roster["members"]) == 1 and roster["members"][0]["name"] == viewer["name"]
    c.delete(path + "/invite").raise_for_status()
    new_code = c.post(path + "/invite").json()["code"]
    c.post("/api/login", json=viewer).raise_for_status()
    assert c.get(path + "/shared").is_success
    assert c.post(join, json={"code": code}).status_code == 404
    c.delete(path + "/membership").raise_for_status()
    assert c.get(path + "/shared").status_code == 404
    c.post(join, json={"code": new_code}).raise_for_status()
    c.post("/api/login", json=owner).raise_for_status()
    c.delete(path + "/members/" + roster["members"][0]["id"]).raise_for_status()
    c.post("/api/login", json=viewer).raise_for_status()
    assert c.get(path + "/shared").status_code == 404
    assert c.get("/api/notebooks").json() == []
    assert c.post(join, json={"code": new_code}).status_code == 404


def test_compile_keys_grading_and_ownership(client):
    c = client
    account(c)
    material = "Regression predicts numeric quantities from measured examples. Classification assigns observations to named categories."
    body = dict(topic="Comparing models", material=material, days=5)
    created = c.post("/api/compile", json=body)
    assert created.status_code == 201, created.text
    path = "/api/notebooks/" + created.json()["id"]
    state = c.get(path+"/learning").json()
    assert len(state["tasks"]) == 3 and state["path"]["compiled"]
    assert len(state["path"]["lessons"]) == 2
    assert '"answer":' not in c.get(path+"/learning").text
    assert {e["kind"] for e in c.get(path).json()["entries"]} >= {"source", "slides", "recall", "roadmap"}
    assert c.post(path+"/final", json=dict(revision=0, answers=[1, 2])).status_code == 409
    assert c.post(path+"/final", json=dict(revision=1, answers=[1, 2])).json()["total"] == 2
    copy = "/api/notebooks/" + c.post(path+"/duplicate").json()["id"]
    for p, revision in [(path, 2), (copy, 1)]:
        result = c.patch(p+"/learning", json=dict(action="check", concept="unit1", answer=2, revision=revision))
        assert result.json()["results"]["unit1"]["type"] == "check"
    account(c)
    assert c.post(path+"/final", json=dict(revision=3, answers=[1, 2])).status_code == 404


def test_board_collaboration_and_vault_boundary(client):
    c = client
    owner = account(c)
    book = c.post("/api/notebooks", json={"title": "Shared"}).json()["id"]
    path = "/api/notebooks/" + book
    board, vault = path+"/board", path+"/vault"
    file = c.post(vault, data={"category": "Report"}, files={"file": ("report.txt", b"owner only")}).json()["id"]
    assert c.get(vault+"/"+file).content == b"owner only"
    code = c.post(path+"/invite").json()["code"]
    member = account(c)
    c.post("/api/notebooks/join", json=dict(code=code)).raise_for_status()
    assert c.get(board).status_code == 404
    assert c.get(vault).status_code == c.get(vault+"/"+file).status_code == 404
    assert "report.txt" not in c.get(path+"/shared").text
    c.post("/api/login", json=owner).raise_for_status()
    assert c.patch(board,json=dict(change="share",revision=0,challenge="Draw a graph")).is_success
    c.post("/api/login", json=member).raise_for_status()
    assert c.patch(board,json=dict(change="clear",revision=1)).status_code == 403
    stroke = dict(change="draw",revision=1,mark=dict(color="#121212",tool="Line",points=[[3,2],[5,6]]))
    assert c.patch(board,json=stroke).json()["marks"][0]["author"] == member["name"]
    assert c.patch(board,json=stroke).status_code == 409
    c.post("/api/login", json=owner).raise_for_status()
    assert c.patch(board,json=dict(change="close",revision=2)).is_success
    c.post("/api/login", json=member).raise_for_status()
    assert c.get(board).status_code == 404


def test_playground_and_mentor_contracts(client, monkeypatch):
    c = client
    p = notebook(c)
    assert c.post(p+"/sql",json={"sql":"SELECT COUNT(*) FROM scores"}).json()["rows"] == [[6]]
    assert c.post(p+"/sql",json={"sql":"SELECT * FROM users"}).status_code == 422
    assert c.post(p+"/sql",json={"sql":"UPDATE scores SET score=99"}).status_code == 422
    assert c.post(p+"/train",json=dict(model="KNN",size=200,noise=0.1)).status_code == 422
    for model in ("KNN","K-means","Linear regression","Logistic regression","Decision tree","Random forest","Neural network","PCA"):
        result = c.post(p+"/train",json=dict(model=model,size=4,noise=.15)).json()
        assert result["points"] and isinstance(result["score"],float)
    body = dict(mode="Council",roles=["Professor","Practitioner"],prompt="Graph traversal")
    monkeypatch.setattr(tools,"generate",lambda *args: {"sections":[dict(heading="Professor",text="Only one")]})
    assert c.post(p+"/mentor", json=body).status_code == 502
    monkeypatch.setattr(tools,"generate",lambda *args: {"sections":[dict(heading=r,text="Example") for r in body["roles"]]})
    assert len(c.post(p+"/mentor",json=body).json()["sections"]) == 2


def test_opt_in_study_providers(client, monkeypatch):
    c = client
    p = notebook(c)
    scene = dict(scene="Sorting", objective="Count swaps", parameter=6, rate=.1, steps=10)
    monkeypatch.setattr(tools, "generate", lambda *args: scene)
    request = dict(mode="Playground", prompt="Sort six values")
    assert c.post(p + "/scene", json=request).json() == scene
    scene["steps"] = 500
    assert c.post(p + "/scene", json=request).status_code == 502
    scene.update(steps=10, scene="Unsupported")
    assert c.post(p + "/scene", json=request).status_code == 422

    monkeypatch.setattr(tools, "gemini", lambda data: {"candidates": [{"content": {"parts": [
        {"text": '{"transcript":"x=1","feedback":"Check sign","steps":["Simplify"]}'}
    ]}}]})
    assert c.post(p + "/board/read", json={"png": "abcd"}).json()["transcript"] == "x=1"
    monkeypatch.setattr(tools, "request_json", lambda *args, **kwargs: [
        {"id": "demo/open"}, {"id": "demo/closed", "private": True}])
    assert c.get(p + "/datasets?q=graph").json() == [{"id": "demo/open", "downloads": 0}]
    monkeypatch.setattr(tools, "request_json", lambda *args, **kwargs: {"tree": [
        {"path": "course/main.py", "type": "blob"}, {"path": "data.db", "type": "blob"}]})
    assert c.get(p + "/repository?repo=demo/course").json()["files"] == ["course/main.py"]

    unit = dict(title="Vectors", text="A vector has magnitude and direction.", example="Displacement",
                mistake="Ignoring direction", questions=[dict(prompt="Two plus two?", answer=4, reason="Add")] * 3)
    monkeypatch.setattr(tools, "generate", lambda *args: {"lessons": [unit] * 3})
    monkeypatch.setattr(tools, "videos", lambda query: {"links": [{"title": "Vectors", "id": "example"}]})
    course = dict(topic="Vectors", ai=True, playlist=True)
    book = c.post("/api/compile", json=course).json()["id"]
    path = c.get("/api/notebooks/" + book + "/learning").json()["path"]
    assert path["resources"][0]["concepts"] == ["unit1"]
    assert path["lessons"][0]["questions"][0] == "Two plus two?"
    unit["questions"][0]["answer"] = 1.5
    assert c.post("/api/compile", json=course).status_code == 502


def test_career_evidence_isolation(client, monkeypatch):
    from backend import career
    c = client
    root = "/api/career"
    assert c.get(root).status_code == 401
    owner = account(c)
    initial = c.get(root).json()
    assert initial["token"] is None
    assert all(not {"key", "explanation", "cases"} & set(item) for item in initial["lessons"])
    assert c.post(root+"/interview/loops?choice=0").json()["correct"]
    token = c.post(root+"/share?enabled=true").json()["token"]
    url = root+"/verify/"+token
    assert "Loops" not in c.get(url).text
    body = {"language": "Python", "code": "private solution", "passed": True}
    monkeypatch.setenv("CODE_RUNNER_URL", "")
    assert c.post(root+"/grade/loops", json=body).status_code == 503
    assert c.get(root).json()["lessons"][0]["attempts"] == 0

    def runner(code, language, stdin):
        assert code == body["code"] and language == "Python"
        total = sum(n for n in map(int, stdin.split()) if n > 0 and n % 2 == 0)
        return {"accepted": passing, "stdout": str(total), "answer": stdin}

    monkeypatch.setattr(career, "execute", runner)
    passing = False
    assert c.post(root+"/grade/loops", json=body).json() == {"passed": 0, "total": 3}
    assert "Loops" not in c.get(url).text
    passing = True
    assert c.post(root+"/grade/loops", json=body).json() == {"passed": 3, "total": 3}
    assert c.get(root).json()["lessons"][0]["verified"]
    account(c)
    assert c.get(root).json()["token"] is None
    assert not c.get(root).json()["lessons"][0]["verified"]
    c.post(root+"/share?enabled=false")
    public = c.get(url).text
    assert owner["name"] in public and "Loops" in public and "1/3" in public
    assert body["code"] not in public and "attempts" not in public
    c.post("/api/login", json=owner)
    c.post(root+"/share?enabled=false")
    assert c.get(url).status_code == 404


def test_groq_tutor_provider(client, monkeypatch):
    import httpx
    from backend import career
    path = "/api/career/tutor"
    body = {"question": "What is refraction?", "history": [{"role":"user", "content":"Teach optics"}]}
    assert client.post(path, json=body).status_code == 401
    account(client)
    monkeypatch.setenv("GROQ_API_KEY", "")
    assert client.post(path, json=body).status_code == 503
    monkeypatch.setenv("GROQ_API_KEY", "private-key")
    monkeypatch.setenv("GROQ_MODEL", "test-model")

    def respond(url, headers, json, timeout):
        assert url == "https://api.groq.com/openai/v1/chat/completions" and headers["Authorization"] == "Bearer private-key"
        assert json["messages"][1] == body["history"][0]
        assert json["model"] == "test-model" and json["max_completion_tokens"] == 1800
        return httpx.Response(200, json=result, request=httpx.Request("POST", url))

    monkeypatch.setattr(career.httpx, "post", respond)
    result = {"choices":[{"finish_reason":"stop","message":{"content":"Light bends."}}]}
    assert client.post(path, json=body).json() == {"answer":"Light bends."}
    result["choices"][0]["finish_reason"] = "length"
    assert client.post(path, json=body).status_code == 502
    result["choices"] = []
    failure = client.post(path, json=body)
    assert failure.status_code == 502 and "private-key" not in failure.text


def test_groq_default_and_unavailable_model(client, monkeypatch):
    import httpx
    from backend import career

    account(client)
    monkeypatch.setenv("GROQ_API_KEY", "private-key")
    monkeypatch.delenv("GROQ_MODEL", raising=False)

    def unavailable(url, headers, json, timeout):
        assert json["model"] == "openai/gpt-oss-20b"
        return httpx.Response(404, request=httpx.Request("POST", url))

    monkeypatch.setattr(career.httpx, "post", unavailable)
    response = client.post("/api/career/tutor", json={"question": "Explain refraction."})
    assert response.status_code == 503
    assert "GROQ_MODEL" in response.text and "private-key" not in response.text


def test_tutor_context_and_modes_provider(client, monkeypatch):
    import httpx
    import json as codec
    from backend import career, tutor

    path = "/api/career/tutor"
    preview = path+"/preview"
    body = {"question": "Dijkstra routes and syllabus"}
    assert client.post(preview, json=body).status_code == 401
    base = notebook(client)
    book = base.split("/")[-1]
    assert client.post(preview, json=body).json() == []
    body["scope"] = book
    client.patch(base+"/learning", json={"revision":1, "action":"check","concept":"dijkstra","answer":10}).raise_for_status()
    client.put("/api/notes/"+str(uuid4()),json={"title":"Dijkstra", "body":"my-private-route", "book":book,"revision":0}).raise_for_status()
    client.put("/api/notes/"+str(uuid4()),json={"title":"Other", "body":"outside-notebook","revision":0}).raise_for_status()
    client.post(base+"/sources",files={"file":("syllabus.txt", b"Dijkstra routes and syllabus unit 9")}).raise_for_status()
    refs = client.post(preview,json=body).json()
    assert {"Note","History","Syllabus","Source","Roadmap"} <= {r["kind"] for r in refs}
    assert "my-private-route" in str(refs) and "unit 9" in str(refs)
    assert "outside-notebook" not in str(refs) and "needs review" in str(refs)
    assert all(len(r["text"]) <= 750 for r in refs) and len(refs)<=10
    workspace = client.post(preview,json={**body,"scope":"workspace"}).json()
    assert any(r["kind"]=="CodeLab" for r in workspace)

    sent = []
    answer = 'According to [1]...'
    def respond(url, headers, json, timeout):
        sent.append(json["messages"])
        if "Diagram mode" in sent[-1][0]["content"]:
            assert json["response_format"] == {"type":"json_object"}
        else:
            assert "response_format" not in json
        result = {"choices":[{"finish_reason":"stop","message":{"content":answer}}]}
        return httpx.Response(200, json=result, request=httpx.Request("POST", url))

    monkeypatch.setenv("GROQ_API_KEY","stub")
    monkeypatch.setattr(career.httpx,"post",respond)
    for mode in tutor.MODES:
        if mode=="Diagram":
            continue
        response = client.post(path,json={**body,"mode":mode,"marks":10})
        assert response.json()["sources"] == client.post(preview,json={**body,"mode":mode}).json()
        assert mode+" mode" in sent[-1][0]["content"]
        if mode=="Exam":
            assert "10 marks" in sent[-1][0]["content"]
        assert "my-private-route" in sent[-1][-1]["content"]
        assert "my-private-route" not in sent[-1][0]["content"]
    graph = {"answer":"Route","nodes":["A","B"],"edges":[[0,1]]}
    answer = codec.dumps(graph)
    for diagram in ["flowchart","mind map","architecture"]:
        assert client.post(path,json={**body,"mode":"Diagram","diagram":diagram}).json()["edges"]==[[0,1]]
        assert diagram in sent[-1][0]["content"]
    answer = codec.dumps({**graph,"edges":[[0,20]]})
    assert client.post(path,json={**body,"mode":"Diagram"}).status_code==502
    assert client.post(path,json={**body,"marks":7}).status_code==422
    assert client.post(path,json={**body,"mode":"Admin"}).status_code==422
    account(client)
    assert client.post(preview,json=body).status_code==404
    assert client.post(path,json=body).status_code==404
    assert "my-private-route" not in client.post(preview,json={**body,"scope":"workspace"}).text


def test_ollama_tutor_ownership(client, monkeypatch):
    from backend import local_ai

    path = "/api/career/tutor"
    body = {"provider": "ollama", "question": "Explain BFS."}
    monkeypatch.setenv("PRISM_OLLAMA_MODEL", "test-local")
    assert client.post(path, json=body).status_code == 401
    book = notebook(client).split("/")[-1]
    assert client.get("/api/career").json()["ollama"] == "test-local"
    calls = []

    def reply(messages, structured):
        calls.append(messages)
        assert not structured
        return "Breadth first", {}

    monkeypatch.setattr(local_ai, "generate", reply)
    body["scope"] = book
    assert client.post(path, json=body).json()["answer"] == "Breadth first"
    account(client)
    assert client.post(path, json=body).status_code == 404
    assert len(calls) == 1


def test_ollama_rejects_remote_and_partial_replies(monkeypatch):
    import httpx
    from fastapi import HTTPException
    from backend import local_ai

    monkeypatch.setenv("PRISM_OLLAMA_MODEL", "test-local")
    details = {"model_info": {"size": 1}, "remote_model": "cloud"}
    calls = []

    def post(self, path, json):
        calls.append(path)
        data = details if path == "/api/show" else {
            "message": {"content": "partial"}, "done": True, "done_reason": "length"
        }
        return httpx.Response(200, json=data, request=httpx.Request("POST", path))

    monkeypatch.setattr(httpx.Client, "post", post)
    with pytest.raises(HTTPException) as error:
        local_ai.generate([])
    assert error.value.status_code == 503
    assert calls == ["/api/show"]
    del details["remote_model"]
    with pytest.raises(HTTPException) as error:
        local_ai.generate([])
    assert error.value.status_code == 502
