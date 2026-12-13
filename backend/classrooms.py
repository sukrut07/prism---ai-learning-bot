import secrets
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import insert, select, update
from sqlalchemy.exc import IntegrityError
from .auth import current
from .db import classrooms, members, database

router = APIRouter(prefix="/api/classrooms")

class Meeting(BaseModel):
    meet: str = Field(default="", pattern=r"^(https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3})?$")

class Room(Meeting):
    name: str = Field(min_length=1, max_length=100, pattern=r"\S")

class Join(BaseModel):
    code: str = Field(min_length=1, max_length=32)

@router.get("")
def rooms(user=Depends(current), db=Depends(database)):
    uid = user["id"]
    rows = db.execute(select(classrooms).where((classrooms.c.owner == uid) | classrooms.c.id.in_(
        select(members.c.room).where(members.c.person == uid))).order_by(classrooms.c.name)).mappings()
    return [dict(id=r["id"], name=r["name"], meet=r["meet"], host=r["owner"]==uid,
                 invite=r["invite"] if r["owner"]==uid else None) for r in rows]

@router.post("", status_code=201)
def create(body: Room, user=Depends(current), db=Depends(database)):
    key = uuid4().hex
    db.execute(insert(classrooms).values(id=key, owner=user["id"], name=body.name.strip(),
               meet=body.meet, invite=secrets.token_hex(6)))
    db.commit()
    return {"id":key}

@router.post("/join")
def join(body: Join, user=Depends(current), db=Depends(database)):
    key = db.scalar(select(classrooms.c.id).where(classrooms.c.invite == body.code.strip().lower()))
    if not key:
        raise HTTPException(404,"No classroom matches that invite code.")
    try:
        db.execute(insert(members).values(room=key,person=user["id"]))
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.scalar(select(members.c.room).where(members.c.room==key,members.c.person==user["id"])):
            raise
    return {"id":key}

@router.put("/{key}/meeting")
def meeting(key:str, body:Meeting, user=Depends(current), db=Depends(database)):
    result=db.execute(update(classrooms).where(classrooms.c.id==key,classrooms.c.owner==user["id"]).values(meet=body.meet))
    if not result.rowcount:
        raise HTTPException(404,"Classroom not found.")
    db.commit()
    return {"meet":body.meet}
