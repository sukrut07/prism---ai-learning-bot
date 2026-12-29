import os
from fastapi import HTTPException
from sqlalchemy import (BigInteger, Column, Date, ForeignKey, Index, Integer, JSON, MetaData,
                        String, Table, Text, create_engine, event)
from sqlalchemy.orm import Session

url = os.getenv("DATABASE_URL", "sqlite:///./prism.sqlite")
if url.startswith(("postgres://", "postgresql://")):
    url = "postgresql+psycopg://" + url.split("://", 1)[1]
hosted = os.getenv("VERCEL_ENV") in ("production", "preview") or os.getenv("PRISM_HOSTED") == "1"
missing_db = hosted and not url.startswith("postgresql+psycopg://")
# Public Academy routes can run without storage. Never fall back to hosted SQLite.
engine = None if missing_db else create_engine(url, pool_pre_ping=True, **(
    {"connect_args": {"check_same_thread": False}} if url.startswith("sqlite") else {}))

if engine is not None and engine.dialect.name == "sqlite":
    @event.listens_for(engine, "connect")
    def foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

meta = MetaData()
users = Table("users", meta, Column("id", String(40), primary_key=True),
              Column("name", String(80), unique=True, nullable=False), Column("password", Text, nullable=False),
              Column("preferred_name", String(60)),
              Column("resume_token", String(64)),
              Column("focus_goal", Integer, nullable=False, server_default="50"))
visits = Table("study_visits", meta,
               Column("owner", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
               Column("day", Date, primary_key=True))
sessions = Table("sessions", meta, Column("token", String(64), primary_key=True),
                 Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
                 Column("expires", Integer, nullable=False))
books = Table("notebooks", meta, Column("id", String(40), primary_key=True),
              Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
              Column("title", String(120), nullable=False))
studio_data = Table("studio_data", meta,
    Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
    Column("kind", String(32), primary_key=True),
    Column("content", JSON, nullable=False), Column("revision", Integer, nullable=False))
items = Table("entries", meta, Column("id", String(64), primary_key=True),
              Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), nullable=False),
              Column("kind", String(40), nullable=False), Column("title", String(200), nullable=False),
              Column("content", JSON, nullable=False), Column("revision", Integer, nullable=False),
              Column("created", BigInteger, nullable=False))
Index("entry_lookup", items.c.book, items.c.kind, items.c.created)

def database():
    if engine is None:
        raise HTTPException(503, "Storage unavailable. Configure a PostgreSQL DATABASE_URL for this deployment.")
    with Session(engine) as session:
        yield session

jobs = Table("jobs",meta,Column("id",String(40),primary_key=True),
             Column("book",ForeignKey("notebooks.id",ondelete="CASCADE"),nullable=False,index=True),
             Column("request_key",String(64),unique=True,nullable=False),Column("prompt",Text,nullable=False),
             Column("state",String(20),nullable=False),Column("updated",Integer,nullable=False),
             Column("attempts",Integer,nullable=False),Column("lease",String(40)),
             Column("result",String(64)),Column("error",Text))

notes = Table("dashboard_notes", meta,
              Column("id", String(36), primary_key=True),
              Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
              Column("title", String(120), nullable=False), Column("body", Text, nullable=False), Column("book", String(40)), Column("tags", String(240)),
              Column("revision", Integer, nullable=False))

classrooms = Table("classrooms", meta,
    Column("id", String(40), primary_key=True),
    Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
    Column("name", String(100), nullable=False), Column("meet", String(100), nullable=False),
    Column("invite", String(32), nullable=False, unique=True))
members = Table("class_members", meta,
    Column("room", ForeignKey("classrooms.id", ondelete="CASCADE"), primary_key=True),
    Column("person", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True))

study = Table("study_state", meta,
    Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
    Column("data", JSON, nullable=False), Column("revision", Integer, nullable=False),
    Column("updated", BigInteger, nullable=False))
assignments = Table("assignments", meta,
    Column("id", String(40), primary_key=True),
    Column("room", ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False),
    Column("title", String(120), nullable=False), Column("due", String(10), nullable=False),
    Column("material", Text, nullable=False))

notebook_invites = Table("notebook_invites", meta,
    Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
    Column("code", String(12), unique=True, nullable=False))
notebook_members = Table("notebook_members", meta,
    Column("book", ForeignKey("notebooks.id", ondelete="CASCADE"), primary_key=True),
    Column("person", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True))

skill_attempts = Table("skill_attempts", meta,
    Column("id", Integer, primary_key=True),
    Column("owner", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("skill", String(40), nullable=False),
    Column("passed", Integer, nullable=False),
    Column("created", BigInteger, nullable=False))

pathways = Table("pathways", meta,
    Column("owner", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("revision", Integer, nullable=False),
    Column("data", JSON, nullable=False))

lectures = Table("class_lectures", meta,
    Column("id", String(40), primary_key=True),
    Column("room", ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("title", String(120), nullable=False), Column("due", Date, nullable=False),
    Column("url", Text, nullable=False), Column("seconds", Integer, nullable=False),
    Column("questions", JSON, nullable=False))

class_progress = Table("class_progress", meta,
    Column("room", ForeignKey("classrooms.id", ondelete="CASCADE"), primary_key=True),
    Column("person", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("revision", Integer, nullable=False), Column("data", JSON, nullable=False))

launch_shares = Table("launch_shares", meta,
    Column("owner", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("token", String(64), unique=True, nullable=False),
    Column("expires", BigInteger),
    Column("snapshot", JSON, nullable=False))

coding_intervals = Table("coding_intervals",meta,
    Column("owner",ForeignKey("users.id",ondelete="CASCADE"),primary_key=True),
    Column("started",BigInteger,primary_key=True),
    Column("ended",BigInteger,nullable=False),
    Column("subject",String(12),nullable=False))
