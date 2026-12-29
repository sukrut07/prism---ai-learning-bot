"""Career practice is account-scoped, independent of editable notebook content."""

from datetime import datetime, timezone
from html import escape
from urllib.parse import urlsplit
import os
import secrets
import time
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, update

from .auth import current
from .computation import execute
from .db import books, database, skill_attempts, users, sessions
from . import local_ai
from .tutor import Chat, context, instructions, parse_diagram, prompt

router = APIRouter(prefix="/api/career")


def excerpts(body, person, db):
    labs = []
    if body.scope == "workspace":
        for skill, score in progress(db, person.id).items():
            if LESSONS[skill]["track"] == body.track:
                labs.append(
                    f"{LESSONS[skill]['name']} · {score['attempts']} attempts · {score['verified'] or 'not yet passed'}"
                )
    return context(db, person.id, body, labs)


@router.post("/tutor/preview")
def preview(body: Chat, person=Depends(current), db=Depends(database)):
    return excerpts(body, person, db)


@router.post("/tutor/reading")
def reading(body: Chat, person=Depends(current), db=Depends(database)):
    from .reading import library, lookup

    refs = library() if body.scope == "general" else excerpts(body, person, db)
    return lookup(body.question, refs)


@router.post("/tutor")
def tutor(body: Chat, person=Depends(current), db=Depends(database)):
    refs = excerpts(body, person, db)
    messages = [
        {"role": "system", "content": instructions(body, refs)},
        *(turn.model_dump() for turn in body.history),
        {"role": "user", "content": prompt(body, refs)},
    ]
    structured = body.mode == "Diagram"
    if body.provider == "ollama":
        answer, _ = local_ai.generate(messages, structured)
    else:
        answer = groq(messages, structured)
    try:
        result = (
            parse_diagram(answer)
            if body.mode == "Diagram"
            else {"answer": answer[:8000]}
        )
        if refs:
            result["sources"] = refs
        return result
    except ValueError as exc:
        raise HTTPException(
            502, "The tutor returned an invalid diagram. Try fewer nodes."
        ) from exc


def groq(messages, structured=False):
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "The academic tutor needs GROQ_API_KEY on the server.")
    try:
        response = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            timeout=45,
            headers={"Authorization": "Bearer " + key},
            json={
                "model": os.getenv("GROQ_MODEL", "").strip()
                or "openai/gpt-oss-20b",
                **({"response_format": {"type": "json_object"}} if structured else {}),
                "max_completion_tokens": 1800,
                "messages": messages,
            },
        )
        if response.status_code == 404:
            raise HTTPException(503, "Groq model unavailable. Check GROQ_MODEL and model access on the server.")
        response.raise_for_status()
        choice = response.json()["choices"][0]
        answer = choice["message"]["content"].strip()
        if not answer or choice["finish_reason"] != "stop":
            raise ValueError()
        return answer
    except (
        httpx.HTTPError,
        ValueError,
        KeyError,
        IndexError,
        TypeError,
        AttributeError,
    ) as exc:
        raise HTTPException(
            502,
            "Groq could not answer. Check the API key, rate limits and model or retry.",
        ) from exc


TRACKS = {"python": "Python", "computer-science": "Computer science"}


def lesson(track, name, task, sample, question, options, key, explanation):
    return dict(
        track=track,
        name=name,
        task=task,
        sample=sample,
        question=question,
        options=options,
        key=key,
        explanation=explanation,
    )


LESSONS = {
    "loops": lesson(
        "python",
        "Loops & conditions",
        "Read space-separated integers. Print the sum of the positive even values.",
        "2 -4 3 6 → 8",
        "How much extra space does a running total need for bounded sums?",
        ["Constant", "Linear", "Quadratic"],
        0,
        "Keep one accumulator and update it as each value arrives.",
    ),
    "lists": lesson(
        "python",
        "Lists",
        "Read space-separated integers. Rotate the list one step right and print it with spaces.",
        "2 7 1 → 1 2 7",
        "Why is inserting at the front of a Python list linear time?",
        ["It sorts the list", "Existing references shift", "It hashes each value"],
        1,
        "A list stores references in a contiguous array. Insertion at zero moves the existing references.",
    ),
    "maps": lesson(
        "python",
        "Dictionaries",
        "Read space-separated lowercase words. Print the first word that occurs once, or -1.",
        "red sky red → sky",
        "What is the average lookup cost for a Python dictionary with good hashes?",
        ["O(n)", "O(log n)", "O(1)"],
        2,
        "A hash locates a slot directly on average. Collisions can increase the cost.",
    ),
    "stack": lesson(
        "computer-science",
        "Stacks",
        "Read a nonempty string of round and square brackets. Print YES for proper nesting, otherwise NO.",
        "([]) → YES",
        "Which opening bracket must a closing bracket match?",
        ["Oldest unmatched", "Newest unmatched", "Any of the same type"],
        1,
        "Nested pairs close inside out. Push openers and compare each closer with the stack top.",
    ),
    "queue": lesson(
        "computer-science",
        "Queues",
        "Read integers. Positive values join a FIFO queue. Zero removes the front if present. Print the final front or -1.",
        "9 4 0 → 4",
        "Which Python operation removes the oldest item in constant time after appending on the right?",
        ["deque.popleft()", "list.pop(0)", "list.pop()"],
        0,
        "A deque supports efficient removal at either end. Removing list index zero shifts the rest.",
    ),
    "bfs": lesson(
        "computer-science",
        "Breadth-first search",
        "Read n m then m lines of undirected edges u v. Print the minimum hops from vertex 0 to n−1 or -1 if unreachable.",
        "3 2\n0 1\n1 2\n→ 2",
        "When does ordinary BFS guarantee minimum path cost?",
        ["Any positive weights", "Only trees", "Equal positive edge costs"],
        2,
        "FIFO traversal visits vertices in increasing hop count. With equal positive costs this also minimizes cost.",
    ),
}


def cases(skill):
    # Fresh inputs make replaying a fixed output list less useful.
    a, b = secrets.randbelow(500) + 1, secrets.randbelow(500) + 1
    word = "".join(secrets.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(6))
    depth = 2 + a % 15
    hops = 2 + b % 12
    chain = "\n".join(f"{i + 1} {i}" for i in range(hops))
    return {
        "loops": [
            (f"-2 1 {2 * a} {2 * b}", str(2 * (a + b))),
            ("-8 7", "0"),
            ("4 4", "8"),
        ],
        "lists": [(f"{a} 0 {b}", f"{b} {a} 0"), ("-1", "-1"), ("3 3 2 1", "1 3 3 2")],
        "maps": [(f"a {word} a c", word), ("q q", "-1"), ("z x x y", "z")],
        "stack": [
            ("(" * depth + "[]" + ")" * depth, "YES"),
            ("[]" * depth + "([)]", "NO"),
            ("]", "NO"),
            ("((", "NO"),
        ],
        "queue": [(f"0 {a} {b} 0 9", str(b)), ("3 0", "-1"), ("0 0 5", "5")],
        "bfs": [
            ("5 5\n0 1\n1 2\n2 4\n3 0\n4 3", "2"),
            ("3 1\n0 1", "-1"),
            ("1 0", "0"),
            (f"{hops + 1} {hops}\n{chain}", str(hops)),
        ],
    }[skill]


def progress(db, owner):
    result = {k: {"attempts": 0, "verified": None} for k in LESSONS}
    for row in db.execute(
        select(skill_attempts)
        .where(skill_attempts.c.owner == owner)
        .order_by(skill_attempts.c.id)
    ):
        if row.skill in result:
            state = result[row.skill]
            state["attempts"] += 1
            if row.passed and not state["verified"]:
                state["verified"] = (
                    datetime.fromtimestamp(row.created, timezone.utc).date().isoformat()
                )
    return result


def resume_origin():
    try:
        url = urlsplit(os.getenv("RESUME_PUBLIC_URL", "").strip())
        if (
            url.scheme in {"http", "https"}
            and url.hostname
            and not url.username
            and not url.password
            and url.path in {"", "/"}
            and not url.query
            and not url.fragment
            and url.port != 0
            and not any(c.isspace() for c in url.netloc)
        ):
            return f"{url.scheme}://{url.netloc}"
    except ValueError:
        pass
    return ""


@router.get("")
def profile(person=Depends(current), db=Depends(database)):
    scores = progress(db, person.id)
    lessons = [
        dict(
            id=k,
            **scores[k],
            **{f: v for f, v in lesson.items() if f not in ("key", "explanation")},
        )
        for k, lesson in LESSONS.items()
    ]
    return {
        "tracks": TRACKS,
        "resumeOrigin": resume_origin(),
        "notebooks": db.execute(
            select(books.c.id, books.c.title)
            .where(books.c.owner == person.id)
            .order_by(books.c.title)
        )
        .mappings()
        .all(),
        "lessons": lessons,
        "name": person.name,
        "token": db.scalar(select(users.c.resume_token).where(users.c.id == person.id)),
        "runner": bool(os.getenv("CODE_RUNNER_URL")),
        "ollama": local_ai.model_name(),
        "tutor": bool(os.getenv("GROQ_API_KEY", "").strip()),
    }


class Submission(BaseModel):
    code: str = Field(min_length=1, max_length=16000, pattern=r"\S")
    language: Literal["Python", "JavaScript", "C++", "Java"]


@router.post("/grade/{skill}")
def grade(skill: str, body: Submission, person=Depends(current), db=Depends(database)):
    if skill not in LESSONS:
        raise HTTPException(404, "Unknown skill.")
    if LESSONS[skill]["track"] == "python" and body.language != "Python":
        raise HTTPException(422, "Use Python for this track.")
    checks = cases(skill)
    passed = 0
    for stdin, expected in checks:
        run = execute(body.code, body.language, stdin + "\n")
        passed += int(run["accepted"] and run["stdout"].strip() == expected)
    db.execute(
        skill_attempts.insert().values(
            owner=person.id,
            skill=skill,
            passed=int(passed == len(checks)),
            created=int(time.time()),
        )
    )
    db.commit()
    return {"passed": passed, "total": len(checks)}


@router.post("/interview/{skill}")
def interview(skill: str, choice: int, person=Depends(current), db=Depends(database)):
    item = LESSONS.get(skill)
    if not item or choice not in range(len(item["options"])):
        raise HTTPException(422, "Choose a valid answer.")
    from . import pathway, skills
    revision, state = pathway.load(db, person.id)
    skills.record_attempt(state, "Python" if item["track"]=="python" else "DSA",
                          "interview:"+skill, choice == item["key"], "Interview practice")
    pathway.save(db, person.id, revision, state)
    return {"correct": choice == item["key"], "feedback": item["explanation"]}


@router.post("/share")
def share(enabled: bool, person=Depends(current), db=Depends(database)):
    token = secrets.token_urlsafe(32) if enabled else None
    db.execute(update(users).where(users.c.id == person.id).values(resume_token=token))
    db.commit()
    return {"token": token}


@router.get("/verify/{token}", response_class=HTMLResponse)
def verify(token: str, db=Depends(database)):
    owner = db.execute(
        select(users.c.id, users.c.name).where(users.c.resume_token == token)
    ).first()
    if not owner or (
        owner.id.startswith("demo:")
        and not db.scalar(
            select(sessions.c.user_id).where(
                sessions.c.user_id == owner.id, sessions.c.expires > time.time()
            )
        )
    ):
        raise HTTPException(404, "Invalid or revoked résumé.")
    scores = progress(db, owner.id)
    parts = []
    for track, title in TRACKS.items():
        skills = [k for k, v in LESSONS.items() if v["track"] == track]
        rows = [
            f"<li><strong>{LESSONS[k]['name']}</strong> · {scores[k]['verified']}<p>{LESSONS[k]['task']}</p></li>"
            for k in skills
            if scores[k]["verified"]
        ]
        parts.append(
            f"<h2>{title} · {len(rows)}/{len(skills)} labs passed</h2><ul>{''.join(rows)}</ul>"
        )
    from .pathway import load
    from .skills import overview, evidence

    _, state = load(db, owner.id)
    from .passport import render

    details = ""
    if state.get("published"):
        nodes = overview(state, *evidence(db, owner.id))["nodes"]
        review = state.get("review", {})
        if review.get("defense") and review["repo"] != "sample":
            parts.append(
                f"<p>Code Defense · {escape(review['repo'])} · tree {escape(review['sha'][:12])} · {review['defense']['score']}% on repository questions</p>"
            )
        from .passport import coverage

        details = coverage(db, owner.id, nodes, state.get("experience", False))
    return render(owner.name, owner.id.startswith("demo:"), details, parts)
