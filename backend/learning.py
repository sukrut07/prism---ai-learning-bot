import time
from typing import Literal
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import insert, update, select
from sqlalchemy.exc import IntegrityError
from pydantic import BaseModel, Field
from .academy import graphs, templates
from .db import books, database, items, study
from .notebooks import notebook, entry
from .practice import mastery
from .computation import execute
from .compiler import assessment
from .db import studio_data

router = APIRouter(prefix="/api/notebooks/{book}")


def initialize(db, book, data):
    db.execute(insert(study).values(book=book, data=data, updated=time.time_ns() // 10**6, revision=1))


def read_state(db, book):
    row = db.execute(select(study).where(study.c.book == book)).mappings().first()
    return {**row["data"], "revision": row["revision"]} if row else {"revision": 0}


def save(db, book, data):
    revision = data.pop("revision")
    if revision:
        changed = db.execute(update(study).where(study.c.book == book, study.c.revision == revision)
            .values(data=data, revision=revision + 1, updated=time.time_ns() // 10**6))
        if not changed.rowcount:
            raise HTTPException(409, "Notebook changed. Reload to continue.")
    else:
        try:
            initialize(db, book, data)
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Notebook changed. Reload to continue.")
    db.commit()
    return {**data, "revision": revision + 1}


class Action(BaseModel):
    revision: int = Field(ge=0)
    action: Literal["open", "review", "practice", "check", "reset", "pin", "archive", "rename",
                    "save", "task", "edit-task", "delete-task", "done", "focus", "complete"]
    concept: str = Field(default="", max_length=60)
    value: str = Field(default="", max_length=24000)
    tab: str = Field(default="", max_length=40)
    due: str = Field(default="", max_length=10)
    answer: int | None = None
    key: str = Field(default="", max_length=200)


def assess(state, lesson, body, template):
    if body.answer is None:
        raise HTTPException(422, "Supply a whole number.")
    history = state.setdefault("history", [])
    past = [e["correct"] for e in history if e["concept"] == lesson.id and e["type"] == "check"]
    independent = body.action == "check"
    index = 1 + len(past) % (len(lesson.questions)-1) if independent else 0
    question = lesson.questions[index]
    correct = body.answer == question.answer
    now = int(time.time())
    event = dict(concept=lesson.id, type=body.action, question=index, correct=correct,
                 feedback=question.reason, time=now)
    history.append(event)
    if independent:
        results = past + [correct]
        event.update(estimate=mastery(results), due=now + (3 if correct else 1)*86400,
                     met=results[-2:] == [True, True])
        progress = state.setdefault("results", {})
        progress[lesson.id] = event
        if not correct:
            target = next(iter(lesson.requires), lesson.id)
            if lesson.id == "dijkstra":
                target = "paths" if not progress.get("paths", {}).get("correct") else "heap"
                state["recovery"] = {"origin": lesson.id, "target": target}
            elif state.get("recovery", {}).get("target") == lesson.id:
                target = lesson.id
            event["next"] = target
            event["advice"] = ("Check the prerequisite before retrying." if target != lesson.id
                               else "Review the worked example, then try a different question.")
        else:
            if state.get("recovery", {}).get("target") == lesson.id:
                event["next"] = state.pop("recovery")["origin"]
                event["advice"] = "Prerequisite check passed. Try a different question in the original lesson."
                state["recommendation"] = event
                return
            if state.get("recovery", {}).get("origin") == lesson.id:
                state.pop("recovery")
            ready = [l.id for l in template.lessons if not progress.get(l.id, {}).get("correct")
                     and all(progress.get(p, {}).get("correct") for p in l.requires)]
            event["next"] = next(iter(ready), lesson.id)
            event["advice"] = "Try the next available check." if ready else "Revisit this concept at revision time."
        state["recommendation"] = event


@router.get("/learning")
def learning(book: str, owned=Depends(notebook), db=Depends(database)):
    return read_state(db, book)


@router.patch("/learning")
def change(book: str, body: Action, owned=Depends(notebook), db=Depends(database)):
    state = read_state(db, book)
    if state["revision"] != body.revision:
        raise HTTPException(409, "This notebook changed. Refresh before submitting again.")
    action = body.action
    if action in ("pin", "archive"):
        state[action] = not state.get(action, False)
    elif action == "rename":
        if not 1 <= len(body.value.strip()) <= 120:
            raise HTTPException(422, "Supply a name of up to 120 characters.")
        db.execute(update(books).where(books.c.id == book).values(title=body.value.strip()))
    elif action == "reset":
        if not state.get("demo"):
            raise HTTPException(422, "Only the sample can be reset.")
        state["saved"] = {k: v for k, v in state.get("saved", {}).items() if k.startswith("studio-")}
        for field in ("history", "results", "recommendation", "recovery", "resume", "reviewed", "final", "completed"):
            state.pop(field, None)
        for row in db.execute(select(items).where(items.c.book == book, items.c.kind == "recall")).mappings():
            if row["content"].get("seed"):
                db.execute(update(items).where(items.c.id == row["id"]).values(
                    content={"cards": row["content"]["cards"], "seed": True}, revision=row["revision"] + 1))
    elif action == "save":
        if not body.key or len(state.get("saved", {})) >= 150 and body.key not in state["saved"]:
            raise HTTPException(422, "Choose an existing file or bookmark.")
        state.setdefault("saved", {})[body.key] = body.value
    elif action in ("task", "edit-task", "delete-task", "done"):
        tasks = state.setdefault("tasks", [])
        if action == "task":
            task = {"id": uuid4().hex}
            tasks.append(task)
        else:
            task = next((t for t in tasks if t["id"] == body.key), None)
            if not task:
                raise HTTPException(404, "Task not found.")
        if action == "delete-task":
            tasks.remove(task)
        elif action == "done":
            task["done"] = not task.get("done", False)
            if task["done"]:
                task["completedAt"] = int(time.time())
            else:
                task.pop("completedAt", None)
        else:
            from datetime import date
            try:
                due = date.fromisoformat(body.key if action == "task" else body.due)
            except ValueError:
                raise HTTPException(422, "Choose a due date.")
            if body.tab not in ("Exam", "Study", "Assignment") or not 1 <= len(body.value.strip()) <= 240:
                raise HTTPException(422, "Choose a task type and a title up to 240 characters.")
            task.update(due=due.isoformat(), title=body.value.strip(), kind=body.tab)
    elif action == "complete":
        completed = state.setdefault("completed", [])
        if body.key in completed:
            completed.remove(body.key)
        else:
            completed.append(body.key)
    elif action == "focus":
        if body.answer and 0 < body.answer <= 14400:
            state.setdefault("sessions", {})[body.key] = dict(seconds=body.answer, time=int(time.time()))
    else:
        path = state.get("path") or {}
        concepts = {l["id"] for l in path.get("lessons", [])}
        if body.concept and body.concept not in concepts:
            raise HTTPException(422, "Unknown concept.")
        if action == "open":
            state["resume"] = dict(concept=body.concept, tab=body.tab, key=body.key, position=body.value[:6])
        elif action == "review" and body.concept:
            reviewed = state.setdefault("reviewed", {})
            reviewed.setdefault(body.concept, int(time.time()))
        elif action in ("practice", "check") and (template := assessment(db, book, path)):
            lesson = next((l for l in template.lessons if l.id == body.concept), None)
            if not lesson:
                raise HTTPException(422, "Choose a graph lesson.")
            assess(state, lesson, body, template)
        else:
            raise HTTPException(422, "Choose a supported lesson activity.")
    return save(db, book, state)


@router.post("/duplicate")
def duplicate(book: str, owned=Depends(notebook), db=Depends(database)):
    new = uuid4().hex
    title = (owned["title"][:110] + " · copy")
    db.execute(insert(books).values(id=new, owner=owned["owner"], title=title))
    state = read_state(db, book)
    initialize(db, new, {"path": state.get("path")})
    rows = db.execute(select(items).where(items.c.book == book, items.c.kind.in_(
        ["source", "slides", "diagram", "document", "roadmap", "recall", "audio", "video"]))).mappings().all()
    keys = db.scalar(select(studio_data.c.content).where(studio_data.c.book == book, studio_data.c.kind == "keys"))
    if keys:
        db.execute(insert(studio_data).values(book=new, kind="keys", content=keys, revision=1))
    mapping = {r["id"]: uuid4().hex for r in rows}
    for row in rows:
        content = dict(row["content"])
        if row["kind"] == "recall":
            content = {"cards": content["cards"]}
        if "source" in content:
            content["source"] = mapping.get(content["source"])
        for ref in content.get("references", []):
            ref["source"] = mapping.get(ref["source"])
        entry(db, new, row["kind"], row["title"], content, mapping[row["id"]])
    db.commit()
    return {"id": new, "title": title}


class Submission(BaseModel):
    concept: Literal["prim", "dijkstra"]
    code: str = Field(min_length=1, max_length=16000)
    language: Literal["Python", "C++", "Java"]


@router.post("/challenge")
def challenge(book: str, body: Submission, owned=Depends(notebook), db=Depends(database)):
    if (read_state(db, book).get("path") or {}).get("id") != graphs.id:
        raise HTTPException(404, "Choose a graph notebook.")
    cases = [("4 4\n0 1 2\n0 2 1\n1 2 2\n1 3 3\n", "6" if body.concept == "prim" else "5"),
             ("4 2\n0 1 2\n0 3 7\n", "-1" if body.concept == "prim" else "7"),
             ("3 1\n0 2 0\n", "-1" if body.concept == "prim" else "0")]
    passed = 0
    for stdin, expected in cases:
        result = execute(body.code, body.language, stdin)
        if result["accepted"] and result["stdout"].strip() == expected:
            passed += 1
    row = entry(db, book, "challenge", body.concept, {"answer": f"{passed}/{len(cases)} hidden cases passed.",
                "code": body.code, "language": body.language, "passed": passed})
    db.commit()
    return row

