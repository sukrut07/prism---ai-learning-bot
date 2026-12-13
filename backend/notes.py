from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import insert, select, update
from sqlalchemy.exc import IntegrityError
from .auth import current
from .db import database, notes, books

router = APIRouter(prefix="/api/notes")

class Draft(BaseModel):
    book: str | None = None
    tags: str = Field(default="", max_length=240)
    title: str = Field(min_length=1, max_length=120, pattern=r"\S")
    body: str = Field(max_length=50000)
    revision: int = Field(ge=0)

@router.get("")
def list_notes(user=Depends(current), db=Depends(database)):
    return db.execute(select(notes.c.id, notes.c.book, notes.c.tags, notes.c.title, notes.c.body, notes.c.revision)
                      .where(notes.c.owner == user["id"]).order_by(notes.c.title, notes.c.id)).mappings().all()

@router.put("/{key}")
def save_note(key: UUID, draft: Draft, user=Depends(current), db=Depends(database)):
    if draft.book and not db.scalar(select(books.c.id).where(books.c.id == draft.book, books.c.owner == user["id"])):
        raise HTTPException(404, "Notebook not found.")
    record = dict(book=draft.book, tags=draft.tags, id=str(key), title=draft.title.strip(), body=draft.body, revision=draft.revision+1)
    owned = (notes.c.id == str(key)) & (notes.c.owner == user["id"])
    if draft.revision == 0:
        try:
            db.execute(insert(notes).values(**record, owner=user["id"]))
        except IntegrityError:
            db.rollback()
            previous = db.execute(select(notes).where(owned)).mappings().first()
            if previous and all(previous[k] == v for k, v in record.items()):
                return record
            raise HTTPException(409, "This note has already changed. Reopen the saved version.")
    else:
        changed = db.execute(update(notes).where(owned, notes.c.revision == draft.revision)
                             .values(**record))
        if not changed.rowcount:
            raise HTTPException(409, "The saved version changed. Copy your draft before reloading.")
    db.commit()
    return record
