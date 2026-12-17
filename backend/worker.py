import time
from uuid import uuid4
from fastapi import HTTPException
from sqlalchemy import and_,or_,select,update
from sqlalchemy.orm import Session
from .canvas import Request,build_canvas
from .db import engine,jobs

def work_once(bind=engine):
    now=int(time.time())
    expired=and_(jobs.c.state=="running",jobs.c.updated<now-600)
    available=or_(jobs.c.state=="queued",expired)
    with Session(bind) as db:
        db.execute(update(jobs).where(expired,jobs.c.attempts>=2).values(state="failed",error="Worker interrupted twice.",updated=now))
        row=db.execute(select(jobs).where(available,jobs.c.attempts<2).order_by(jobs.c.updated).limit(1)).mappings().first()
        if not row:
            db.commit()
            return False
        key=row["id"]
        token=uuid4().hex
        claim=db.execute(update(jobs).where(jobs.c.id==key,available,jobs.c.attempts==row["attempts"]).values(
            state="running",updated=now,lease=token,attempts=row["attempts"]+1))
        db.commit()
        if claim.rowcount!=1:
            return False
        owned=and_(jobs.c.id==key,jobs.c.lease==token,jobs.c.state=="running")
        try:
            result=build_canvas(row["book"],Request(prompt=row["prompt"]),db)
            saved=db.execute(update(jobs).where(owned).values(state="completed",result=result["id"],updated=int(time.time())))
            if saved.rowcount==1:
                db.commit()
            else:
                db.rollback()
        except Exception as exc:
            db.rollback()
            error=str(exc.detail) if isinstance(exc,HTTPException) else "Canvas generation failed."
            db.execute(update(jobs).where(owned).values(state="failed",error=error[:300],updated=int(time.time())))
            db.commit()
        return True

if __name__=="__main__":
    if engine is None:
        raise RuntimeError("The Canvas worker requires a PostgreSQL DATABASE_URL.")
    while True:
        if not work_once():
            time.sleep(1)
