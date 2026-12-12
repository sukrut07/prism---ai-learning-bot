import secrets
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from .db import database, items
from .notebooks import notebook, entry

router = APIRouter(prefix="/api/notebooks/{book}")

def mastery(observations):
    # Fixed illustrative BKT parameters. Self-ratings are excluded.
    p = 0.2
    for correct in observations:
        evidence = p * (0.9 if correct else 0.1)
        other = (1-p) * (0.2 if correct else 0.8)
        posterior = evidence / (evidence + other)
        p = posterior + (1-posterior)*0.1
    return p

def problem(concept, a, b, c):
    if concept == "Path weights":
        return f"Two consecutive edges weigh {a} and {b}. What is the total weight?", a+b
    return f"From A to C, the direct edge costs {c}. Going via B costs {a} then {b}. What is the shortest distance?", min(c,a+b)

@router.post("/practice")
def practice(book: str, owned=Depends(notebook), db=Depends(database)):
    past = db.execute(select(items.c.content).where(items.c.book==book, items.c.kind=="attempt").order_by(items.c.created)).scalars().all()
    concept = "Path weights" if past and not past[-1]["correct"] else "Shortest paths"
    a,b,c = [secrets.randbelow(15)+1 for _ in range(3)]
    question, _ = problem(concept,a,b,c)
    row = entry(db,book,"question",concept,{"question":question,"edges":[a,b,c],"open":True})
    db.commit()
    return row

class Submission(BaseModel):
    answer: int = Field(ge=0,le=100000)

@router.post("/practice/{key}")
def assess(book: str, key: str, body: Submission, owned=Depends(notebook), db=Depends(database)):
    row = db.execute(select(items).where(items.c.book==book,items.c.kind=="question",items.c.id==key)).mappings().first()
    if not row:
        raise HTTPException(404,"Question not found.")
    changed=db.execute(update(items).where(items.c.id==key,items.c.revision==1).values(
        revision=2,content={**row["content"],"open":False}))
    if changed.rowcount!=1:
        raise HTTPException(409,"This question was already graded.")
    concept=row["title"]
    correct_answer=problem(concept,*row["content"]["edges"])[1]
    correct=body.answer==correct_answer
    past=db.execute(select(items.c.content).where(items.c.book==book,items.c.kind=="attempt",items.c.title==concept)
                    .order_by(items.c.created,items.c.id)).scalars()
    probability=mastery([x["correct"] for x in past]+[correct])
    result=entry(db,book,"attempt",concept,{"question":key,"answer":body.answer,"expected":correct_answer,
        "correct":correct,"mastery":probability})
    db.commit()
    return result
