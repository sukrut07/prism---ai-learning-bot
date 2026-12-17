"""Room-scoped teaching, timed checkpoints and private assignment responses."""
import math
import time
from datetime import date, datetime, timedelta, timezone
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, HttpUrl, model_validator
from sqlalchemy import insert, select, update
from sqlalchemy.exc import IntegrityError

from .auth import current
from .db import assignments, classrooms, class_progress as records, database, lectures, members, users

router = APIRouter(prefix="/api/classrooms/{room}")
CHUNK = 120


class Question(BaseModel):
    prompt: str = Field(pattern=r"\S", max_length=500)
    choices: list[str] = Field(min_length=2, max_length=4)
    correct: int = Field(ge=0, le=3)

    @model_validator(mode="after")
    def valid(self):
        answers = {x.strip().casefold() for x in self.choices}
        if (self.correct >= len(self.choices) or len(answers) != len(self.choices)
                or any(not x or len(x) > 250 for x in answers)):
            raise ValueError("Provide distinct options and a valid answer index.")
        return self


class Lecture(BaseModel):
    title: str = Field(pattern=r"\S", max_length=120)
    url: HttpUrl
    due: date
    seconds: int = Field(ge=1, le=7200)
    questions: list[Question] = Field(min_length=1, max_length=60)

    @model_validator(mode="after")
    def valid(self):
        if self.url.scheme != "https" or self.url.username or self.url.password:
            raise ValueError("Use an HTTPS video URL without credentials.")
        if len(self.questions) != math.ceil(self.seconds / CHUNK):
            raise ValueError("Each two-minute part needs its own question.")
        return self


class Response(BaseModel):
    answer: str = Field(pattern=r"\S", max_length=4000)


class Event(BaseModel):
    action: Literal["start", "watch", "answer", "restart"]
    part: int = Field(ge=0, lt=60)
    position: float = Field(default=0, ge=0, le=7200)
    choice: int | None = Field(default=None, ge=0, le=3)


def access(db, room, uid):
    owner = db.scalar(select(classrooms.c.owner).where(classrooms.c.id == room))
    if owner == uid:
        return True
    if not db.scalar(select(members.c.room).where(members.c.room == room, members.c.person == uid)):
        raise HTTPException(404, "Classroom unavailable.")
    return False


def load(db, room, uid):
    if access(db, room, uid):
        raise HTTPException(403, "Use a student account to submit work.")
    row = db.execute(select(records.c.revision, records.c.data).where(
        records.c.room == room, records.c.person == uid)).first()
    return row or (0, {})


def save(db, room, uid, revision, data):
    try:
        if not revision:
            db.execute(insert(records).values(room=room, person=uid, data=data, revision=1))
        elif not db.execute(update(records).where(
                records.c.room == room, records.c.person == uid, records.c.revision == revision
        ).values(data=data, revision=revision + 1)).rowcount:
            raise HTTPException(409, "Progress changed. Reload the room.")
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Reload the room to sync progress.")


def today():
    return datetime.now(timezone.utc).date()


def streak(days):
    day = today()
    if day.isoformat() not in days:
        day -= timedelta(days=1)
    count = 0
    while day.isoformat() in days:
        count += 1
        day -= timedelta(days=1)
    return count


@router.post("/lectures", status_code=201)
def publish(room: str, body: Lecture, user=Depends(current), db=Depends(database)):
    if not access(db, room, user["id"]):
        raise HTTPException(403, "Only the teacher can publish.")
    key = uuid4().hex
    db.execute(insert(lectures).values(id=key, room=room, title=body.title, url=str(body.url),
               due=body.due, seconds=body.seconds, questions=[q.model_dump() for q in body.questions]))
    db.commit()
    return {"id": key}


@router.post("/assignments/{key}/submit")
def submit(room: str, key: str, body: Response, user=Depends(current), db=Depends(database)):
    uid = user["id"]
    rev, data = load(db, room, uid)
    if not db.scalar(select(assignments.c.id).where(assignments.c.room == room, assignments.c.id == key)):
        raise HTTPException(404, "Assignment unavailable.")
    data.setdefault("work", {})[key] = {"text": body.answer.strip(), "day": today().isoformat()}
    save(db, room, uid, rev, data)
    return {"submitted": True}


@router.post("/lectures/{key}/progress")
def progress(room: str, key: str, body: Event, user=Depends(current), db=Depends(database)):
    uid = user["id"]
    rev, data = load(db, room, uid)
    lesson = db.execute(select(lectures).where(lectures.c.room == room, lectures.c.id == key)).first()
    if not lesson:
        raise HTTPException(404, "Lecture unavailable.")
    state = data.setdefault("lessons", {}).setdefault(key, {"part": 0, "position": 0})
    part = state["part"]
    if body.part != part or part >= len(lesson.questions):
        raise HTTPException(409, "This checkpoint has changed. Refresh your classroom.")
    start, end = part * CHUNK, min(lesson.seconds, (part + 1) * CHUNK)
    now = time.time()
    passed = None
    if body.action == "restart":
        state.update(position=start, tick=None)
        state.pop("began", None)
    elif body.action == "start":
        state["tick"] = now
        state.setdefault("began", now - (state["position"] - start))
    elif body.action == "watch":
        tick = state.get("tick")
        delta = body.position - state["position"]
        if (not tick or delta < 0 or body.position > end or delta > min(15, now - tick + .85)
                or body.position - start > now - state.get("began", now) + .85):
            raise HTTPException(409, "Playback out of sync. Resume from the saved point.")
        state.update(position=body.position, tick=now)
    else:
        question = lesson.questions[part]
        if state["position"] < end or body.choice is None or body.choice >= len(question["choices"]):
            raise HTTPException(409, "Finish the segment and select an answer.")
        passed = body.choice == question["correct"]
        if passed:
            state.update(part=part + 1, position=end, tick=None)
            data.setdefault("days", {})[today().isoformat()] = True
            state.pop("began", None)
        else:
            state.update(position=start, tick=None)
            state.pop("began", None)
    save(db, room, uid, rev, data)
    return {"part": state["part"], "position": state["position"], "passed": passed}


@router.get("/board")
def board(room: str, user=Depends(current), db=Depends(database)):
    uid = user["id"]
    teacher = access(db, room, uid)
    people = db.execute(select(users.c.id, users.c.name).join(members, members.c.person == users.c.id)
                        .join(classrooms, classrooms.c.id == members.c.room)
                        .where(members.c.room == room, users.c.id != classrooms.c.owner)).all()
    states = dict(db.execute(select(records.c.person, records.c.data).where(records.c.room == room)).all())
    tasks = db.execute(select(assignments).where(assignments.c.room == room).order_by(assignments.c.due)).all()
    lessons = db.execute(select(lectures).where(lectures.c.room == room).order_by(lectures.c.due)).all()
    ranks = []
    for person, name in people:
        state = states.get(person, {})
        progress_by_id = state.get("lessons", {})
        parts = {key: item["part"] for key, item in progress_by_id.items()}
        work = state.get("work", {})
        row = dict(name=name, me=uid == person, points=10 * sum(parts.values()), streak=streak(state.get("days", {})))
        if teacher:
            flags = [f"Missing · {t.title}" for t in tasks if t.due < today().isoformat() and t.id not in work]
            for lesson in lessons:
                if lesson.due < today() and parts.get(lesson.id, 0) < len(lesson.questions):
                    status = "Incomplete" if lesson.id in progress_by_id else "Not started"
                    flags.append(f"{status} · {lesson.title}")
            row.update(flags=flags, work=work, parts=parts)
        ranks.append(row)
    mine = states.get(uid, {})
    return dict(leaderboard=sorted(ranks, key=lambda r: (-r["points"], r["name"])),
                work=mine.get("work", {}), assignments=[dict(t._mapping) for t in tasks],
                lectures=[dict(id=l.id, title=l.title, due=l.due, url=l.url, seconds=l.seconds,
                               questions=[dict(prompt=q["prompt"], choices=q["choices"]) for q in l.questions],
                               progress={k: mine.get("lessons", {}).get(l.id, {}).get(k, 0)
                                         for k in ("part", "position")})
                          for l in lessons])
