from typing import Literal
import time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from .db import database, items
from .notebooks import notebook, entry

router=APIRouter(prefix="/api/notebooks/{book}")
class Mark(BaseModel):
    index:int=Field(ge=0)
    rating:Literal["again","learned"]
    revision:int=Field(ge=1)

@router.post("/recall/{key}")
def rate(book:str,key:str,body:Mark,owned=Depends(notebook),db=Depends(database)):
    row=db.execute(select(items).where(items.c.id==key,items.c.book==book,items.c.kind=="recall")).mappings().first()
    if not row or body.index>=len(row["content"]["cards"]):
        raise HTTPException(404,"Card not found.")
    c=row["content"]
    idx=str(body.index)
    intervals={**c.get("intervals",{})}
    intervals[idx]=1 if body.rating=="again" else min(90,max(2,intervals.get(idx,1)*2))
    due={**c.get("due",{}),idx:int(time.time())+intervals[idx]*86400}
    result=db.execute(update(items).where(items.c.id==key,items.c.revision==body.revision).values(
        content={**c,"intervals":intervals,"due":due,"ratings":{**c.get("ratings",{}),idx:body.rating}}, revision=body.revision+1))
    if result.rowcount!=1:
        raise HTTPException(409,"This deck changed on another device. Refresh before rating.")
    db.commit()
    return {"due":due[idx]}
