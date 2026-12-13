import time
from datetime import date
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import insert, select, update
from .activity import activity_summary, local_zone
from .auth import current
from .db import users, books, database, items, study, assignments, classrooms, members, jobs, notes
from .learning import initialize, read_state, save
from .notebooks import entry, notebook, shared_books

router = APIRouter(prefix="/api")


class FocusGoal(BaseModel):
    minutes: int = Field(ge=5, le=480)


@router.put("/dashboard/goal")
def set_goal(body: FocusGoal, user=Depends(current), db=Depends(database)):
    db.execute(update(users).where(users.c.id == user["id"]).values(focus_goal=body.minutes))
    db.commit()
    return {"minutes": body.minutes}


@router.get("/dashboard")
def dashboard(user=Depends(current), db=Depends(database), zone=Depends(local_zone), offset: int = Query(0, ge=0)):
    owner = books.c.owner == user["id"]
    rows = db.execute(select(books.c.id, books.c.title, study.c.data, study.c.revision, study.c.updated)
        .outerjoin(study).where(owner).order_by(study.c.updated.desc().nulls_last(), books.c.title)).mappings()
    library, queue, weekly, resources = [], [], [], []
    now = int(time.time())
    metrics = dict(assessed=0, correct=0, checks=0, reviewed=0, seconds=0)
    states = {}
    attempts = []
    for row in rows:
        data = row["data"] or {}
        book = row["id"]
        states[book] = data
        path = data.get("path") or {}
        lessons = {l["id"]: l for l in path.get("lessons", [])}
        resume = data.get("resume", {})
        lesson = lessons.get(resume.get("concept"), {})
        if lesson and not data.get("archive") and not resources:
            resources = [dict(book=book,concept=lesson["id"],reason=lesson["title"],title=r["title"])
                         for r in path.get("resources",[]) if lesson["id"] in r["concepts"] and r["available"]][:2]
        library.append(dict(id=book, title=row["title"], revision=row["revision"] or 0,
            updated=row["updated"], pin=data.get("pin", False), archive=data.get("archive", False),
            demo=data.get("demo", False), lesson=lesson.get("title"), resume=resume, path=bool(path)))
        if data.get("demo") or data.get("archive"):
            continue
        metrics["reviewed"] += len(data.get("reviewed", {}))
        metrics["assessed"] += len(data.get("results", {}))
        for event in data.get("history", []):
            if event["type"] == "check":
                metrics["checks"] += 1
                metrics["correct"] += int(event["correct"])
        metrics["seconds"] += sum(s["seconds"] for s in data.get("sessions", {}).values())
        weekly.extend([*data.get("reviewed", {}).values(), *[e["time"] for e in data.get("history", [])],
                       *[s["time"] for s in data.get("sessions", {}).values()]])
        for key, result in data.get("results", {}).items():
            if key in lessons and (not result["correct"] or result["due"] <= now):
                queue.append(dict(book=book, title=lessons[key]["title"], concept=key, tab="Check",
                                  kind="Revision" if result["correct"] else "Needs practice", minutes=5))
        if lesson and lesson["id"] not in data.get("reviewed", {}):
            queue.append(dict(book=book, title=lesson["title"], concept=lesson["id"], tab="Lesson",
                              kind="Continue", minutes=lesson["minutes"]))
        queue.extend(dict(**t, book=book) for t in data.get("tasks", []) if not t.get("done"))
    active = [b["id"] for b in library if not b["archive"] and not b["demo"]]
    records = items.c.book.in_(active)
    for row in db.execute(select(items).where(records, items.c.kind.in_(["recall", "question", "attempt", "roadmap"]))).mappings():
        content = row["content"]
        if row["kind"] == "roadmap":
            state = states[row["book"]]
            completed = state.get("completed", [])
            for i, section in enumerate(content.get("sections", [])):
                if f"{row['id']}-{i}" not in completed:
                    queue.append(dict(book=row["book"], title=section["heading"], kind="Milestone",
                                      feature="roadmap", key=row["id"], minutes=(state.get("path") or {}).get("preferences",{}).get("minutes",25)))
                    break
        if row["kind"] == "attempt":
            attempts.append(row["created"])
            metrics["correct"] += int(content["correct"])
            metrics["checks"] += 1
        if content.get("open") or any(due <= now for due in content.get("due", {}).values()):
            queue.append(dict(book=row["book"], title=row["title"], kind="Revision", minutes=5,
                              feature="practice" if content.get("open") else "revision", key=row["id"]))
    recent = db.execute(select(items.c.id, items.c.book, items.c.title, items.c.kind, items.c.created)
        .where(records, items.c.kind.in_(["slides","audio","video","document","diagram","roadmap","execute","challenge"]))
        .order_by(items.c.created.desc(), items.c.id).limit(8).offset(offset)).mappings().all()
    rooms = select(classrooms.c.id).where((classrooms.c.owner == user["id"]) | classrooms.c.id.in_(
        select(members.c.room).where(members.c.person == user["id"])))
    shared = db.execute(select(assignments).where(assignments.c.room.in_(rooms))
        .order_by(assignments.c.due.desc()).limit(30)).mappings().all()
    alerts = db.execute(select(jobs.c.book, jobs.c.state, jobs.c.error).where(jobs.c.book.in_(active),
        jobs.c.state.in_(["failed","queued","running"])).order_by(jobs.c.updated.desc()).limit(5)).mappings().all()
    activity = activity_summary(db, user["id"], zone, now, states, attempts)
    activity["goal"] = user["focus_goal"]
    return dict(activity=activity, books=library, sharedBooks=shared_books(db, user["id"]), resources=resources, queue=queue, metrics=metrics, recent=recent, assignments=shared, alerts=alerts,
                weekly=[t for t in weekly if t >= now - 604800])


class Assignment(BaseModel):
    title: str = Field(min_length=1, max_length=120, pattern=r"\S")
    due: date
    material: str = Field(max_length=4000)


@router.post("/classrooms/{room}/assignments")
def assign(room: str, body: Assignment, user=Depends(current), db=Depends(database)):
    if not db.scalar(select(classrooms.c.id).where(classrooms.c.id == room, classrooms.c.owner == user["id"])):
        raise HTTPException(404, "Classroom not found.")
    db.execute(insert(assignments).values(id=uuid4().hex, room=room, **body.model_dump(mode="json")))
    db.commit()
    return {"saved": True}


subjects = {
    "machine learning": ["Features and labels", "Linear regression", "Loss functions", "Gradient descent", "Validation", "Neural networks"],
    "operating systems": ["Processes", "Scheduling", "Concurrency", "Deadlocks", "Virtual memory"],
    "java": ["Types and expressions", "Control flow", "Classes", "Interfaces", "Collections", "Exceptions"],
    "linear algebra": ["Vectors", "Matrices", "Linear systems", "Basis and rank", "Eigenvalues"],
    "dsa": ["Complexity", "Arrays", "Stacks and queues", "Trees", "Heaps", "Graphs"],
    "graph algorithms": ["Graphs", "Adjacency lists", "Traversal", "Path costs", "Heaps", "Shortest paths", "Spanning trees"]
}


class Plan(BaseModel):
    topic: str = Field(min_length=1, max_length=120, pattern=r"\S")
    goal: str = Field(max_length=200)
    days: int = Field(ge=1, le=30)
    minutes: int = Field(ge=10, le=240)
    knowledge: str = Field(default="", max_length=250)
    language: str = Field(default="English", max_length=60)
    resource: str = Field(default="Worked examples", max_length=80)
    ai: bool = False


class Milestone(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    text: str = Field(min_length=1, max_length=900)
    example: str = Field(min_length=1, max_length=550)
    objective: str = Field(min_length=1, max_length=300)


class Outline(BaseModel):
    lessons: list[Milestone] = Field(min_length=1, max_length=30)


def milestones(plan):
    if plan.ai:
        import json
        from .tools import generate
        result = Outline.model_validate(generate(json.dumps(plan.model_dump()),
            "Return JSON lessons, exactly one per day in prerequisite order. Each has title, text explaining the concept, example, objective including exercise and self-test. Respect time, language and prior learning."))
        if len(result.lessons) != plan.days:
            raise ValueError()
        return [l.model_dump() for l in result.lessons]
    topics = subjects.get(plan.topic.strip().lower(), [plan.topic + " · " + stage for stage in
        ["Vocabulary", "Core principles", "Worked examples", "Applications", "Limitations"]])
    result = []
    for day in range(plan.days):
        start = day * len(topics) // plan.days
        end = max(start + 1, (day + 1) * len(topics) // plan.days)
        title = ", ".join(topics[start:end])
        task = ("Build a small project and explain one design choice." if day == plan.days-1 else
                "Reconstruct yesterday’s example from memory." if day else "List what you already know and identify two unfamiliar terms.")
        if day == 0 and plan.knowledge.strip():
            task += f" Connect this to your prior knowledge of {plan.knowledge}."
        result.append(dict(title=title, text=f"{task} Study {title} using {plan.resource.lower()} in {plan.language}.",
            example=f"Work through one example of {title}. Change an input, predict the result and check against your source.",
            objective=f"Without notes, explain {title} in your own words. Connect it to {plan.goal}."))
    return result


@router.post("/plans")
def plan(body: Plan, user=Depends(current), db=Depends(database)):
    try:
        lessons = milestones(body)
    except ValueError:
        raise HTTPException(502, "The generated plan was incomplete. Retry or use the local planner.")
    book = uuid4().hex
    db.execute(insert(books).values(id=book, owner=user["id"], title=body.topic.strip()))
    for i, lesson in enumerate(lessons):
        lesson.update(id=str(i), requires=[str(i-1)] if i else [], minutes=body.minutes, questions=[])
    path = dict(id="plan", title=body.topic, description=body.goal, lessons=lessons, resources=[],
                provenance="Gemini" if body.ai else "Local study outline", preferences=body.model_dump())
    initialize(db, book, {"path": path})
    entry(db, book, "roadmap", body.topic, {"planned":True,"sections":[dict(heading=f"Day {i+1}",text=l["title"]+" · "+l["objective"])
                                                        for i,l in enumerate(lessons)]})
    db.commit()
    return {"id":book}


class Regenerate(BaseModel):
    revision: int = Field(ge=1)
    goal: str = Field(min_length=1, max_length=200, pattern=r"\S")


@router.post("/notebooks/{book}/replan")
def replan(book: str, body: Regenerate, owned=Depends(notebook), db=Depends(database)):
    state=read_state(db,book)
    path=state.get("path") or {}
    if state["revision"]!=body.revision or path.get("id")!="plan":
        raise HTTPException(409, "Open the latest version of a Smart Start plan.")
    row=next((r for r in db.execute(select(items).where(items.c.book==book,items.c.kind=="roadmap")
              .order_by(items.c.created)).mappings() if r["content"].get("planned")),None)
    if not row:
        raise HTTPException(404,"Roadmap missing.")
    plan=Plan.model_validate({**path["preferences"],"goal":body.goal})
    try:
        replacement=milestones(plan)
    except ValueError:
        raise HTTPException(502,"Unable to validate the replacement plan.")
    content=row["content"]
    entry(db,book,"version",row["title"],{"artifact":row["id"],"revision":row["revision"],"snapshot":content})
    for i,lesson in enumerate(path["lessons"]):
        if lesson["id"] in state.get("reviewed",{}) or f"{row['id']}-{i}" in state.get("completed",[]):
            continue
        lesson.update(replacement[i])
        content["sections"][i]["text"]=lesson["title"]+" · "+lesson["objective"]
    path.update(preferences=plan.model_dump(),description=body.goal)
    changed=db.execute(update(items).where(items.c.id==row["id"],items.c.revision==row["revision"])
                       .values(content=content,revision=row["revision"]+1))
    if not changed.rowcount:
        raise HTTPException(409,"The roadmap changed while planning. Refresh and retry.")
    return save(db,book,state)

@router.get("/search")
def search(q: str = Query(min_length=2, max_length=100), user=Depends(current), db=Depends(database)):
    """Search private titles and note tags without sending document bodies to the palette."""
    owned = select(books.c.id).where(books.c.owner == user["id"])
    entries = db.execute(select(items.c.id, items.c.book, items.c.title, items.c.kind)
        .where(items.c.book.in_(owned), items.c.kind.not_in(["version","capture"]),
               items.c.title.icontains(q,autoescape=True))
        .order_by(items.c.created.desc()).limit(10)).mappings().all()
    matches = db.execute(select(notes.c.id, notes.c.book, notes.c.title)
        .where(notes.c.owner == user["id"], notes.c.book.in_(owned),
               notes.c.title.icontains(q,autoescape=True) | notes.c.tags.icontains(q,autoescape=True))
        .limit(10)).mappings()
    return [*entries, *[dict(**n,kind="note") for n in matches]]
