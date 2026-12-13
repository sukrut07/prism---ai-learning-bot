import hashlib
import time
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, insert, select
from sqlalchemy.exc import IntegrityError
from .auth import current
from .db import books, database, items, notebook_members, users

router = APIRouter(prefix="/api/notebooks")

def notebook(book: str, user=Depends(current), db=Depends(database)):
    row = db.execute(select(books).where(books.c.id == book, books.c.owner == user["id"])).mappings().first()
    if not row:
        raise HTTPException(404, "Notebook not found.")
    return row

def entry(db, book, kind, title, content, key=None):
    row = dict(id=key or uuid4().hex, book=book, kind=kind, title=title[:200],
               content=content, revision=1, created=int(time.time()*1000))
    db.execute(insert(items).values(**row))
    return row

class Title(BaseModel):
    title: str = Field(min_length=1, max_length=120, pattern=r"\S")

def shared_books(db, person):
    return [dict(row, shared=True) for row in db.execute(
        select(books.c.id, books.c.title, users.c.name.label("owner"))
        .join(notebook_members, notebook_members.c.book == books.c.id)
        .join(users, users.c.id == books.c.owner)
        .where(notebook_members.c.person == person).order_by(books.c.title)
    ).mappings()]


@router.get("")
def list_books(user=Depends(current), db=Depends(database)):
    owned = db.execute(select(books.c.id, books.c.title).where(
        books.c.owner == user["id"]).order_by(books.c.title)).mappings().all()
    return owned + shared_books(db, user["id"])

@router.post("", status_code=201)
def create_book(body: Title, user=Depends(current), db=Depends(database)):
    row = dict(id=uuid4().hex, owner=user["id"], title=body.title.strip())
    db.execute(insert(books).values(**row))
    db.commit()
    return row

@router.get("/{book}")
def read_book(book: str, owned=Depends(notebook), db=Depends(database)):
    return {"id": book, "title": owned["title"], "entries": db.execute(
        select(items).where(items.c.book == book).order_by(items.c.created, items.c.id)).mappings().all()}

@router.delete("/{book}")
def remove_book(book: str, owned=Depends(notebook), db=Depends(database)):
    db.execute(delete(books).where(books.c.id == book))
    db.commit()
    return {"deleted": True}

class LegacySet(BaseModel):
    id: str = Field(max_length=128)
    title: str = Field(min_length=1, max_length=120)
    cards: list[tuple[str, str]] = Field(min_length=1, max_length=1000)
    ratings: dict[str, str] = Field(default_factory=dict)

@router.post("/{book}/import")
def migrate(book: str, body: LegacySet, owned=Depends(notebook), db=Depends(database)):
    key = hashlib.sha256(f"{book}:{body.id}".encode()).hexdigest()
    try:
        entry(db, book, "recall", body.title, {"cards": body.cards, "ratings": body.ratings}, key)
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.scalar(select(items.c.id).where(items.c.id == key, items.c.book == book)):
            raise
    return {"id": key}

@router.post("/default")
def default_book(user=Depends(current), db=Depends(database)):
    key = hashlib.sha256(("dashboard:"+user["id"]).encode()).hexdigest()[:32]
    try:
        db.execute(insert(books).values(id=key,owner=user["id"],title="Study desk"))
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.scalar(select(books.c.id).where(books.c.id==key,books.c.owner==user["id"])):
            raise
    return {"id":key}

class StudyPlan(BaseModel):
    goal: str = Field(min_length=1, max_length=120, pattern=r"\S")
    topics: str = Field(min_length=1,max_length=1200,pattern=r"\S")
    days: int = Field(ge=1,le=30)

@router.post("/{book}/study-plan")
def study_plan(book:str, body:StudyPlan, owned=Depends(notebook), db=Depends(database)):
    topics=[t.strip() for t in body.topics.splitlines() if t.strip()]
    if not topics or len(topics)>30:
        raise HTTPException(422,"Enter between one and thirty study topics.")
    sections=[]
    for day in range(body.days):
        start=day*len(topics)//body.days
        end=max(start+1,(day+1)*len(topics)//body.days)
        focus=", ".join(topics[start:end])
        first_day=(start*body.days+len(topics)-1)//len(topics)
        steps=["Read your sources and write a short explanation of", "Work through a practice example for", "Test yourself without notes on"]
        task=steps[min(2,max(0,day-first_day))]
        sections.append({"heading":f"Day {day+1}","text":f"{task} {focus}."})
    result=entry(db,book,"roadmap",body.goal,{"sections":sections})
    db.commit()
    return result
