"""Exchange server-originated Firebase credentials or provision a private demo."""

import os
from functools import partial
import secrets
from typing import Literal
from uuid import uuid4

import httpx
from google.oauth2.id_token import verify_firebase_token
from google.auth.transport.requests import Request
from google.auth.exceptions import GoogleAuthError
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, SecretStr
from sqlalchemy import insert, select, update
from sqlalchemy.exc import IntegrityError

from .activity import local_zone
from .auth import SignupProfile, digest, hasher, issue
from .db import database, pathways, users, study

router = APIRouter(prefix="/api/auth")


class Credentials(BaseModel):
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: SecretStr = Field(min_length=6, max_length=128)
    action: Literal["register", "login"]
    profile: SignupProfile | None = None


@router.get("/options")
def options():
    return {
        "firebase": bool(
            os.getenv("FIREBASE_API_KEY", "").strip()
            and os.getenv("FIREBASE_PROJECT_ID", "").strip()
        ),
        "demos": os.getenv("PRISM_DEMOS", "1") == "1",
    }


@router.post("/firebase")
def firebase(
    body: Credentials,
    response: Response,
    db=Depends(database),
    zone=Depends(local_zone),
):
    key = os.getenv("FIREBASE_API_KEY", "").strip()
    project = os.getenv("FIREBASE_PROJECT_ID", "").strip()
    if not key or not project:
        raise HTTPException(503, "Firebase is not configured. Use local sign-in.")
    if body.action == "register" and not body.profile:
        raise HTTPException(422, "Enter your preferred name and daily focus goal.")
    method = "signUp" if body.action == "register" else "signInWithPassword"
    try:
        result = httpx.post(
            "https://identitytoolkit.googleapis.com/v1/accounts:" + method,
            params={"key": key},
            json={
                "email": body.email,
                "password": body.password.get_secret_value(),
                "returnSecureToken": True,
            },
            timeout=10,
        )
        if result.status_code == 429:
            raise HTTPException(429, "Please try again later.")
        if result.status_code == 400:
            raise HTTPException(
                401,
                "Firebase could not complete this request. Check your credentials and sign-in method.",
            )
        result.raise_for_status()
        data = result.json()
        # Only accept a completed password exchange, never a user-supplied ID or pending MFA.
        if (
            not isinstance(data, dict)
            or not data.get("idToken")
            or not isinstance(data.get("localId"), str)
            or not data["localId"]
            or data.get("mfaPendingCredential")
        ):
            raise HTTPException(401, "Firebase sign-in incomplete.")
    except (httpx.HTTPError, ValueError):
        raise HTTPException(503, "Firebase is unavailable. Try again later.") from None
    try:
        fetch = Request()
        claims = verify_firebase_token(
            data["idToken"],
            partial(fetch, timeout=8),
            audience=project,
        )
        if (
            claims["iss"] != "https://securetoken.google.com/" + project
            or claims["sub"] != data["localId"]
        ):
            raise ValueError
    except (
        ValueError,
        TypeError,
        KeyError,
        IndexError,
        AttributeError,
        GoogleAuthError,
    ):
        raise HTTPException(401, "Unable to verify Firebase identity.") from None
    uid = "fb:" + digest(project + "\0" + data["localId"])[:36]
    name = db.scalar(select(users.c.name).where(users.c.id == uid))
    if not name:
        if not body.profile:
            raise HTTPException(428, "Enter your preferred name and daily focus goal to finish setting up PRISM.")
        name = "Learner " + uid[3:15]
        try:
            db.execute(
                insert(users).values(
                    id=uid, name=name, password=hasher.hash(secrets.token_urlsafe(48)),
                    **body.profile.model_dump(),
                )
            )
            db.flush()
        except IntegrityError:
            db.rollback()
            name = db.scalar(select(users.c.name).where(users.c.id == uid))
            if not name:
                raise HTTPException(409, "Please retry sign-in.")
    issue(db, uid, response, zone)
    return {"name": name}


PROFILES = {
    "maya": (
        "AI/ML Engineer Intern",
        "ml",
        {"Python": {"0": True, "1": True}, "ML": {"0": True, "1": False}},
    ),
    "leo": (
        "Backend Engineer",
        "graphs",
        {"Git": {"0": True, "1": True, "2": True}, "DSA": {"0": False}},
    ),
    "ira": (
        "Data Analyst",
        "ml",
        {"SQL": {"0": True, "1": True}, "Python": {"0": True, "1": False}},
    ),
}


@router.post("/demo/{profile}")
def demo_account(
    profile: Literal["maya", "leo", "ira"],
    response: Response,
    db=Depends(database),
    zone=Depends(local_zone),
):
    from .demo import provision

    if not options()["demos"]:
        raise HTTPException(404, "Demo accounts are disabled.")
    role, template, checks = PROFILES[profile]
    uid = "demo:" + uuid4().hex
    name = f"Demo {profile.title()} {uid[-10:]}"
    db.execute(
        insert(users).values(
            id=uid, name=name, password=hasher.hash(secrets.token_urlsafe(48))
        )
    )
    db.execute(
        insert(pathways).values(
            owner=uid, revision=1, data={"role": role, "checks": checks}
        )
    )
    from datetime import datetime, timedelta

    book = provision(template, {"id": uid}, db, commit=False)["id"]
    state = db.scalar(select(study.c.data).where(study.c.book == book))
    state["demo"] = False
    # Only disposable, explicitly labeled demo identities receive illustrative activity.
    now = datetime.now(zone)
    schedule = {
        "maya": [2, 1, 3, 0, 2, 4, 1],
        "leo": [1, 3, 1, 4, 0, 2, 2],
        "ira": [2, 2, 1, 3, 1, 2, 3],
    }
    state["sessions"] = {
        uuid4().hex: {
            "seconds": 900,
            "time": int((now - timedelta(days=6 - i)).timestamp()),
        }
        for i, count in enumerate(schedule[profile])
        for _ in range(count)
    }
    state["reviewed"] = {
        lesson["id"]: int((now - timedelta(days=3 - i)).timestamp())
        for i, lesson in enumerate(state["path"]["lessons"][:2])
    }
    db.execute(update(study).where(study.c.book == book).values(data=state))
    issue(db, uid, response, zone)
    return {"name": name}
