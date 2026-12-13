"""Account calendar boundaries and activity totals for the Study Desk."""
from collections import defaultdict
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import Header
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from .db import visits


def local_zone(x_time_zone: str = Header(default="UTC", max_length=100)):
    try:
        return ZoneInfo(x_time_zone)
    except (ValueError, ZoneInfoNotFoundError):
        return ZoneInfo("UTC")


def record_visit(db, owner, zone):
    # A refresh, simultaneous tabs or a second login still count once.
    insert = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
    db.execute(insert(visits).values(owner=owner, day=datetime.now(zone).date()).on_conflict_do_nothing())


def streak(dates, today):
    current = best = 0
    previous = None
    for day in sorted(set(dates)):
        if day > today:
            break
        current = current + 1 if previous and day - previous == timedelta(days=1) else 1
        best = max(current, best)
        previous = day
    if previous and (today - previous).days > 1:
        current = 0
    return {"current": current, "best": best}


def activity_summary(db, owner, zone, now, states, attempts):
    today = datetime.fromtimestamp(now, zone).date()
    start = today - timedelta(days=90)
    dates = db.scalars(select(visits.c.day).where(visits.c.owner == owner)).all()
    daily = defaultdict(lambda: dict(reviews=0, attempts=0, seconds=0, sessions=0, completed=0))
    tasks = []

    def count(timestamp, field, amount=1):
        day = datetime.fromtimestamp(timestamp, zone).date()
        if start <= day <= today:
            daily[day.isoformat()][field] += amount

    for book, state in states.items():
        if state.get("demo") or state.get("archive"):
            continue
        for timestamp in state.get("reviewed", {}).values():
            count(timestamp, "reviews")
        for event in state.get("history", []):
            count(event["time"], "attempts")
        for session in state.get("sessions", {}).values():
            count(session["time"], "sessions")
            count(session["time"], "seconds", session["seconds"])
        for task in state.get("tasks", []):
            tasks.append(dict(task, book=book))
            if task.get("done") and task.get("completedAt"):
                count(task["completedAt"], "completed")
    for created in attempts:
        count(created / 1000, "attempts")

    return {
        "today": today.isoformat(),
        "days": dict(daily),
        "tasks": tasks,
        "streak": streak(dates, today),
        "visits": [day.isoformat() for day in dates if start <= day <= today],
    }
