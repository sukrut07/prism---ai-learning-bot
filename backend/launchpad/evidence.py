"""Derive private learning evidence. Never project raw study state into public records."""

from collections import Counter
from datetime import datetime, timezone
import re
import time
from sqlalchemy import select
from .. import skills
from ..db import coding_intervals, books, items, skill_attempts, study

WEIGHTS = dict(knowledge=35, practical=30, project=20, retention=15)
ROLES = {
    "Software Development Engineer": ["DSA", "Git", "Design", "SQL"],
    "Machine Learning Engineer": ["Python", "ML", "SQL", "Model Deployment"],
    "AI Engineer": [
        "Python",
        "ML",
        "Deep Learning",
        "Natural Language Processing",
        "Model Deployment",
    ],
    "Data Scientist": ["Python", "SQL", "ML", "Statistics"],
    "Data Analyst": ["SQL", "Python", "Statistics"],
    "Full Stack Developer": ["React", "Git", "SQL", "Design", "FastAPI"],
    "Backend Developer": ["SQL", "Design", "DSA", "Git", "FastAPI"],
    "Cloud Engineer": ["Computer Networks", "Operating Systems", "Git", "Design"],
    "Research Intern": ["Statistics", "Python", "Git"],
    "Custom role": [],
}
ALIASES = {
    "machine learning": "ML",
    "system design": "Design",
    "git and github": "Git",
    "github": "Git",
    "data structures and algorithms": "DSA",
    "nlp": "Natural Language Processing",
    "dbms": "Database Management Systems",
}
for term in [
    *skills.BANK,
    *sum(ROLES.values(), []),
    "Java",
    "C++",
    "Computer Vision",
    "Database Management Systems",
    "Docker",
    "JavaScript",
    "TypeScript",
    "Kubernetes",
    "AWS",
    "Excel",
    "R",
    "Linux",
]:
    ALIASES[term.casefold()] = term


def keywords(text):
    return sorted(
        {
            value
            for key, value in ALIASES.items()
            if re.search(r"(?<!\w)" + re.escape(key) + r"(?!\w)", text.casefold())
        }
    )


def day(seconds):
    return datetime.fromtimestamp(seconds, timezone.utc).date().isoformat()


def collect(db, owner, state, profile):
    records = {}

    def skill(name):
        return records.setdefault(
            name,
            dict(
                name=name,
                category="Technical" if name in ALIASES.values() else "Coursework",
                dates=[],
                lessons=0,
                assessments=[],
                labs=[],
                attempted=[],
                projects=[],
                seconds=0,
                evidence=[],
                retention=[],
            ),
        )

    spans, sessions, active, reviews = [], set(), set(), []
    subjects = {}
    for book, title, data in db.execute(
        select(books.c.id, books.c.title, study.c.data)
        .join(study)
        .where(books.c.owner == owner)
    ):
        if data.get("demo") or data.get("archive"):
            continue
        path = data.get("path") or {}
        name = data.get("readingTrack") or {"graphs": "DSA", "ml": "ML"}.get(
            path.get("id")
        )
        tags = keywords(title)
        name = name or (tags[0] if len(tags) == 1 else title)
        subjects[book] = name
        for key, s in data.get("sessions", {}).items():
            if key not in sessions:
                sessions.add(key)
                spans.append((s["time"] - s["seconds"], s["time"], name))
        for concept, t in data.get("reviewed", {}).items():
            row = skill(name)
            row["lessons"] += 1
            row["dates"].append(t)
            row["evidence"].append(f"Lesson · {title} / {concept}")
            reviews.append(dict(name=name, time=t))
        previous = {}
        for e in data.get("history", []):
            row = skill(name)
            row["dates"].append(e["time"])
            if e["type"] == "check":
                row["assessments"].append(
                    dict(
                        method="Academy",
                        time=e["time"],
                        correct=e["correct"],
                        unit=book + ":" + e["concept"],
                    )
                )
                prior = previous.get(e["concept"])
                if prior and e["time"] >= prior + 86400:
                    row["retention"].append(
                        dict(
                            time=e["time"],
                            correct=e["correct"],
                            unit=book + ":" + e["concept"],
                        )
                    )
                if e["correct"]:
                    previous[e["concept"]] = e["time"]
    coding = 0
    previous_end = 0
    for start, stop, name in db.execute(
        select(
            coding_intervals.c.started,
            coding_intervals.c.ended,
            coding_intervals.c.subject,
        )
        .where(coding_intervals.c.owner == owner)
        .order_by(coding_intervals.c.started)
    ):
        spans.append((start, stop, name))
        coding += max(0, stop - max(start, previous_end))
        previous_end = max(previous_end, stop)
    end = 0
    days = Counter()
    for start, stop, name in sorted(spans):
        cursor = max(start, end)
        end = max(end, stop)
        if stop <= cursor:
            continue
        row = skill(name)
        row["seconds"] += stop - cursor
        row["dates"].append(stop - 1)
        while cursor < stop:
            boundary = min(stop, (cursor // 86400 + 1) * 86400)
            days[day(cursor)] += boundary - cursor
            cursor = boundary
    for book, kind, title, content, created in db.execute(
        select(
            items.c.book, items.c.kind, items.c.title, items.c.content, items.c.created
        ).where(
            items.c.book.in_(subjects),
            items.c.kind.in_(["challenge", "attempt", "recall"]),
        )
    ):
        row = skill(subjects[book])
        t = created // 1000
        row["dates"].append(t)
        if kind == "challenge":
            row["attempted"].append(title)
            if content.get("passed") == 3 and title not in row["labs"]:
                row["labs"].append(title)
        elif kind == "attempt":
            row["assessments"].append(
                dict(
                    method="Quiz",
                    time=t,
                    correct=content["correct"],
                    unit=book + ":" + title,
                )
            )
        else:
            reviews.append(dict(name=row["name"], time=t))
    for lab, passed, t in db.execute(
        select(
            skill_attempts.c.skill, skill_attempts.c.passed, skill_attempts.c.created
        )
        .where(skill_attempts.c.owner == owner)
        .order_by(skill_attempts.c.created)
    ):
        name = next((k for k, v in skills.LABS.items() if lab in v), "DSA")
        row = skill(name)
        row["dates"].append(t)
        row["attempted"].append(lab)
        if passed and lab not in row["labs"]:
            row["labs"].append(lab)
            row["evidence"].append(f"CodeLab · {lab} · {day(t)}")
    for name, checks in state.get("checks", {}).items():
        skill(name)["checks"] = checks
    for e in state.get("careerHistory", []):
        row = skill(e["skill"])
        row["dates"].append(e["time"])
        row["assessments"].append(e)
        if e.get("retained"):
            row["retention"].append(e)
    forge = state.get("project")
    if forge and forge["done"]:
        skill(forge["skill"])["evidence"].append(
            f"ProjectForge · {len(forge['done'])} milestones (declared)"
        )
    for project in profile.get("projects", []):
        for name in keywords(project["stack"]):
            skill(name)["projects"].append(project["title"])
    # Repository navigation is evidence of repository understanding only.
    for repo, result in state.get("defenses", {}).items():
        if repo == "sample":
            continue
        row = skill("Repository comprehension")
        row["projects"].append(repo)
        row["dates"].append(result["time"])
        row.setdefault("defenseScores", []).append(result["score"])
        row["project"] = round(sum(row["defenseScores"]) / len(row["defenseScores"]))
    review = state.get("review", {})
    if review.get("repo") and review["repo"] != "sample":
        skill("Repository comprehension")["evidence"].append(
            "Static review · " + review["repo"] + " · " + review["sha"]
        )
    for row in records.values():
        dates = row.pop("dates")
        active.update(map(day, dates))
        history = sorted(row["assessments"], key=lambda e: e["time"])
        row.update(
            first=min(dates, default=None),
            last=max(dates, default=None),
            assessments=history,
            assessed=history[-1]["time"] if history else None,
            needs=skills.PREREQS.get(row["name"], []),
        )
        parts = {}
        checks = row.get("checks", {})
        latest = {
            e["unit"]: e["correct"]
            for e in history
            if e["method"] in ("Academy", "Quiz")
        }
        if checks or latest:
            parts["knowledge"] = round(
                (sum(checks.values()) + sum(latest.values()))
                * 100
                / ((3 if checks else 0) + len(latest))
            )
        applied = {
            e["unit"]: e["correct"]
            for e in history
            if e["method"] == "Applied scenario"
        }
        if row["attempted"] or applied:
            parts["practical"] = round(
                100
                * (len(row["labs"]) + sum(applied.values()))
                / (len(set(row["attempted"])) + len(applied))
            )
        if "project" in row:
            parts["project"] = row["project"]
        if row["retention"]:
            retained = {e["unit"]: e["correct"] for e in row["retention"]}
            parts["retention"] = round(100 * sum(retained.values()) / len(retained))
        score = round(sum(WEIGHTS[k] * v / 100 for k, v in parts.items()))
        stale = bool(
            history
            and (
                not history[-1]["correct"]
                or history[-1]["time"] < time.time() - 90 * 86400
            )
        )
        status = (
            "Needs reassessment"
            if stale
            else "Demonstrated through projects"
            if parts.get("project", 0) >= 75
            else "Assessed"
            if parts.get("knowledge") or parts.get("practical")
            else "Practiced"
            if parts or row["lessons"] or history
            else "Explored"
        )
        row.update(
            score=score,
            parts=parts,
            coverage=sum(WEIGHTS[k] for k in parts),
            status=status,
            next="Revise and retest"
            if stale
            else "Take a knowledge check"
            if not checks
            else "Try an applied exercise"
            if not row["labs"]
            else "Recheck after a day",
        )
    return dict(
        completedProjects=sum(
            1 for p in profile.get("projects", []) if p.get("completed")
        ),
        skills=sorted(records.values(), key=lambda r: -r["score"]),
        days=days,
        active=sorted(active | set(days)),
        seconds=sum(days.values()),
        coding=coding,
        sessions=len(sessions),
        reviews=reviews,
        labs=sum(len(r["labs"]) for r in records.values()),
        assessments=sum(len(r["assessments"]) for r in records.values()),
    )
