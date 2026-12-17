import hashlib
import os
import secrets
import time
from uuid import uuid4
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, StringConstraints
from typing import Annotated
from sqlalchemy import delete, insert, select
from sqlalchemy.exc import IntegrityError
from .activity import local_zone, record_visit
from .db import database, users, sessions

router = APIRouter(prefix="/api")
hasher = PasswordHasher()
dummy = hasher.hash(secrets.token_urlsafe())
cookie = "prism_session"

class Account(BaseModel):
    name: str = Field(min_length=3, max_length=80, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=10, max_length=128)

class SignupProfile(BaseModel):
    preferred_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    focus_goal: int = Field(strict=True, ge=5, le=480)


class Registration(Account):
    profile: SignupProfile


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()

def session_token(request: Request):
    token = request.cookies.get(cookie)
    if not token:
        raise HTTPException(401, "Sign in to open your workspace.")
    return token


def session_user(db, token):
    return db.execute(select(users.c.id, users.c.name, users.c.preferred_name, users.c.focus_goal).join(sessions).where(
        sessions.c.token == digest(token),
        sessions.c.expires > time.time())).mappings().first()


def current(token=Depends(session_token), db=Depends(database)):
    person = session_user(db, token)
    if not person:
        raise HTTPException(401, "Sign in to open your workspace.")
    return person

def issue(db, uid, response, zone):
    record_visit(db, uid, zone)
    token = secrets.token_urlsafe(48)
    ttl = 60 * 60 * 24 * 7
    db.execute(insert(sessions).values(token=digest(token), user_id=uid, expires=int(time.time()) + ttl))
    db.commit()
    response.set_cookie(cookie, token, httponly=True, secure=os.getenv("COOKIE_SECURE") == "1" or os.getenv("VERCEL_ENV") in ("preview", "production"),
                        samesite="strict", max_age=ttl, path="/api")

@router.post("/register", status_code=201)
def register(body: Registration, response: Response, db=Depends(database), zone=Depends(local_zone)):
    uid = uuid4().hex
    name = body.name.lower()
    try:
        db.execute(insert(users).values(id=uid, name=name, password=hasher.hash(body.password),
                                        **body.profile.model_dump()))
        issue(db, uid, response, zone)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Choose another username.")
    return {"name": name}

@router.post("/login")
def login(body: Account, response: Response, db=Depends(database), zone=Depends(local_zone)):
    user = db.execute(select(users).where(users.c.name == body.name.lower())).mappings().first()
    try:
        hasher.verify(user["password"] if user else dummy, body.password)
    except VerifyMismatchError:
        raise HTTPException(401, "Incorrect username or password.")
    if not user:
        raise HTTPException(401, "Incorrect username or password.")
    issue(db, user["id"], response, zone)
    return {"name": user["name"]}

def account_summary(user, db, zone):
    record_visit(db, user["id"], zone)
    db.commit()
    return {"name": user["name"], "preferred_name": user["preferred_name"]}


@router.get("/session")
def session(request: Request, db=Depends(database), zone=Depends(local_zone)):
    """The workspace can check for a session before opening private routes."""
    token = request.cookies.get(cookie)
    user = session_user(db, token) if token else None
    return account_summary(user, db, zone) if user else None


@router.get("/me")
def me(user=Depends(current), db=Depends(database), zone=Depends(local_zone)):
    return account_summary(user, db, zone)

@router.post("/logout")
def logout(request: Request, response: Response, db=Depends(database)):
    db.execute(delete(sessions).where(sessions.c.token == digest(request.cookies.get(cookie, ""))))
    db.commit()
    response.delete_cookie(cookie, path="/api")
    return {"signed_out": True}
