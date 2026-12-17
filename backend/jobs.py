import asyncio
import hashlib
import json
import os
import time
from uuid import UUID,uuid4
from fastapi import APIRouter,Depends,HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import insert,select,update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .canvas import Request
from .db import database,jobs
from .notebooks import notebook

router=APIRouter(prefix="/api/notebooks/{book}/jobs")
class NewJob(Request):
    request_id:UUID

@router.post("",status_code=202)
def enqueue(book:str,body:NewJob,owned=Depends(notebook),db=Depends(database)):
    if os.getenv("VERCEL_ENV") == "preview":
        raise HTTPException(503, "The Canvas worker runs only in production on Vercel.")
    if not all(os.getenv(k, "").strip() for k in ("GEMINI_API_KEY", "GEMINI_MODEL")):
        raise HTTPException(503,"Configure Gemini and start the Smart Canvas worker before submitting jobs.")
    key=hashlib.sha256(f"{book}:{body.request_id}".encode()).hexdigest()
    job=uuid4().hex
    try:
        db.execute(insert(jobs).values(id=job,book=book,request_key=key,prompt=body.prompt,
            state="queued",attempts=0,updated=int(time.time())))
        db.commit()
    except IntegrityError:
        db.rollback()
        existing=db.execute(select(jobs).where(jobs.c.request_key==key)).mappings().one()
        if existing["prompt"]!=body.prompt:
            raise HTTPException(409,"Request identifier already used.")
        job=existing["id"]
    return {"id":job}

def state(db,book,key):
    result=db.execute(select(jobs.c.state,jobs.c.result,jobs.c.error).where(jobs.c.book==book,jobs.c.id==key)).mappings().first()
    if not result:
        raise HTTPException(404,"Job not found.")
    return dict(result)

@router.get("/{key}/events")
def events(book:str,key:str,owned=Depends(notebook),db=Depends(database)):
    state(db,book,key)
    bind = db.get_bind()
    db.rollback()  # Release the read transaction before the long-lived stream.
    async def stream():
        previous=None
        for _ in range(300):
            with Session(bind) as session:
                snapshot=state(session,book,key)
            if snapshot!=previous:
                yield "data: "+json.dumps(snapshot)+"\n\n"
                previous=snapshot
            if snapshot["state"] in ("completed","failed","cancelled"):
                return
            await asyncio.sleep(1)
    return StreamingResponse(stream(),media_type="text/event-stream",headers={"X-Accel-Buffering":"no"})

@router.delete("/{key}")
def cancel(book:str,key:str,owned=Depends(notebook),db=Depends(database)):
    state(db,book,key)
    db.execute(update(jobs).where(jobs.c.id==key,jobs.c.book==book,jobs.c.state.in_(["queued","running"])).values(state="cancelled",updated=int(time.time())))
    db.commit()
    return state(db,book,key)
