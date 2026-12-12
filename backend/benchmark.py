from statistics import median
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from .computation import execute
from .db import database
from .notebooks import notebook, entry

router=APIRouter(prefix="/api/notebooks/{book}")
class Case(BaseModel):
    stdin:str=Field(max_length=2000)
    expected:str=Field(max_length=4000)
class Comparison(BaseModel):
    language:Literal["Python","C","C++","Java","JavaScript"]
    original:str=Field(min_length=1,max_length=16000)
    proposed:str=Field(min_length=1,max_length=16000)
    cases:list[Case]=Field(min_length=1,max_length=3)

@router.post("/benchmark")
def benchmark(book:str,body:Comparison,owned=Depends(notebook),db=Depends(database)):
    trials=[]
    for i,case in enumerate(body.cases):
        for repeat in range(3):
            for label,code in [("original",body.original),("proposed",body.proposed)]:
                run=execute(code,body.language,case.stdin)
                passed=run["accepted"] and run["stdout"].rstrip()==case.expected.rstrip()
                trials.append({"variant":label,"case":i+1,"trial":repeat+1,"passed":passed,"time":run["time"],"memory":run["memory"]})
                if not passed:
                    break
            if not passed:
                break
        if not passed:
            break
    content={"trials":trials,"answer":"Both versions passed the supplied cases." if passed else "Comparison stopped at the first failed case."}
    if passed:
        for label in ["original","proposed"]:
            times=[float(t["time"]) for t in trials if t["variant"]==label and t["time"] is not None]
            if times:
                content["answer"]+=f" {label.capitalize()} median CPU time: {median(times):g} s."
    row=entry(db,book,"benchmark",body.language+" execution comparison",content)
    db.commit()
    return row
