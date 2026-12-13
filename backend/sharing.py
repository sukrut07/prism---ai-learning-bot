"""Read-only notebook membership. Private endpoints continue to require ownership."""
import secrets

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, literal, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from .auth import current
from .db import books, database, items, notebook_invites as invites, notebook_members as members, users
from .notebooks import notebook

router = APIRouter(prefix="/api/notebooks")
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
MATERIALS = ("source", "slides", "document", "diagram", "roadmap")


def insert_for(db, table):
    return (pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert)(table)


@router.get("/{book}/members")
def roster(book: str, owned=Depends(notebook), db=Depends(database)):
    code = db.scalar(select(invites.c.code).where(invites.c.book == book))
    people = db.execute(select(users.c.id, users.c.name).join(members)
                        .where(members.c.book == book).order_by(users.c.name)).mappings().all()
    return {"code": code, "members": people}


@router.post("/{book}/invite")
def issue_invite(book: str, owned=Depends(notebook), db=Depends(database)):
    code = "".join(secrets.choice(ALPHABET) for _ in range(12))
    statement = insert_for(db, invites).values(book=book, code=code)
    db.execute(statement.on_conflict_do_update(index_elements=[invites.c.book], set_={"code": code}))
    db.commit()
    return {"code": code}


@router.delete("/{book}/invite")
def disable_invite(book: str, owned=Depends(notebook), db=Depends(database)):
    db.execute(delete(invites).where(invites.c.book == book))
    db.commit()
    return {"deleted": True}


class Join(BaseModel):
    code: str = Field(min_length=1, max_length=32)


@router.post("/join")
def join(body: Join, user=Depends(current), db=Depends(database)):
    code = "".join(body.code.split()).replace("-", "").upper()
    # PostgreSQL locks the invite. SQLite rechecks it in the write below.
    invite = db.execute(select(invites.c.book, books.c.owner).join(books)
                        .where(invites.c.code == code).with_for_update()).first()
    if not invite:
        raise HTTPException(404, "This code is invalid or disabled. Ask the owner for a new one.")
    if invite.owner == user["id"]:
        return {"id": invite.book, "shared": False}
    active = select(invites.c.book, literal(user["id"])).where(
        invites.c.code == code, invites.c.book == invite.book)
    statement = insert_for(db, members).from_select(["book", "person"], active)
    db.execute(statement.on_conflict_do_nothing())
    if not db.scalar(select(members.c.book).where(members.c.book == invite.book, members.c.person == user["id"])):
        raise HTTPException(404, "This code has been disabled.")
    db.commit()
    return {"id": invite.book, "shared": True}


@router.delete("/{book}/members/{person}")
def remove_member(book: str, person: str, owned=Depends(notebook), db=Depends(database)):
    # Retire the old code in the same transaction to prevent immediate rejoining.
    db.execute(delete(invites).where(invites.c.book == book))
    removed = db.execute(delete(members).where(members.c.book == book, members.c.person == person))
    if not removed.rowcount:
        raise HTTPException(404, "Member not found.")
    db.commit()
    return {"deleted": True}


@router.delete("/{book}/membership")
def leave(book: str, user=Depends(current), db=Depends(database)):
    db.execute(delete(members).where(members.c.book == book, members.c.person == user["id"]))
    db.commit()
    return {"deleted": True}


@router.get("/{book}/shared")
def read_shared(book: str, user=Depends(current), db=Depends(database)):
    membership = select(members.c.book).where(members.c.person == user["id"], members.c.book == book)
    info = db.execute(select(books.c.title, users.c.name).join(users)
                      .where(books.c.id.in_(membership))).first()
    if not info:
        raise HTTPException(404, "Notebook unavailable. Ask the owner for an invitation.")
    rows = db.execute(select(items.c.id, items.c.title, items.c.kind, items.c.content)
                      .where(items.c.book.in_(membership), items.c.kind.in_(MATERIALS))
                      .order_by(items.c.created.desc()))
    materials = []
    for row in rows:
        key, heading = ("passages", "location") if row.kind == "source" else ("sections", "heading")
        sections = [{"heading": part[heading], "text": part["text"]} for part in row.content.get(key, [])]
        materials.append(dict(id=row.id, title=row.title, kind=row.kind, sections=sections))
    return dict(title=info.title, owner=info.name, materials=materials)
