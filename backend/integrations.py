import base64
import hashlib
import secrets
import time
from pathlib import PurePosixPath
from urllib.parse import quote
from fastapi import APIRouter,Depends,File,Form,HTTPException,UploadFile
from pydantic import BaseModel,Field
from sqlalchemy import select,update
from .db import database,items
from .notebooks import notebook,entry
from .sources import passages,LIMIT
from .tools import request_json

router=APIRouter(prefix="/api")

@router.post("/notebooks/{book}/capture")
def create_capture(book:str,owned=Depends(notebook),db=Depends(database)):
    token=secrets.token_urlsafe(32)
    key=hashlib.sha256(token.encode()).hexdigest()
    until=int(time.time())+300
    entry(db,book,"capture","Phone upload",{"expires":until},key)
    db.commit()
    return {"token":token,"expires":until}

@router.post("/capture")
def receive(token:str=Form(max_length=128),file:UploadFile=File(),db=Depends(database)):
    key=hashlib.sha256(token.encode()).hexdigest()
    row=db.execute(select(items).where(items.c.id==key,items.c.kind=="capture")).mappings().first()
    if not row or row["revision"]!=1 or row["content"]["expires"]<=time.time():
        raise HTTPException(410,"Upload session expired or already used.")
    raw=file.file.read(LIMIT+1)
    if len(raw)>LIMIT:
        raise HTTPException(413,"The upload limit is 5 MB.")
    title=PurePosixPath(file.filename or "").name
    if PurePosixPath(title).suffix.lower() not in (".png",".jpg",".jpeg",".webp",".pdf",".txt"):
        raise HTTPException(415,"Choose a photograph, PDF or plain text.")
    content=passages(title,raw)
    claimed=db.execute(update(items).where(items.c.id==key,items.c.revision==1,
        items.c.kind=="capture").values(revision=2))
    if claimed.rowcount!=1 or row["content"]["expires"]<=time.time():
        raise HTTPException(410,"Upload session expired or already used.")
    entry(db,row["book"],"source",title,{"passages":content})
    db.commit()
    return {"uploaded":True}

class RepositoryFile(BaseModel):
    repo:str=Field(pattern=r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$",max_length=180)
    path:str=Field(min_length=1,max_length=300)

@router.post("/notebooks/{book}/github")
def github(book:str,body:RepositoryFile,owned=Depends(notebook),db=Depends(database)):
    parts=body.path.split("/")
    if any(p in ("",".","..") for p in body.repo.split("/")+parts):
        raise HTTPException(422,"Enter a repository and a relative file path.")
    data=request_json("GET","https://api.github.com/repos/"+body.repo+"/contents/"+quote(body.path,safe="/"),
                      headers={"Accept":"application/vnd.github+json"})
    if not isinstance(data,dict) or data.get("type")!="file" or not isinstance(data.get("size"), int) or data["size"]>250000 or data.get("encoding")!="base64":
        raise HTTPException(422,"Select a text file smaller than 250 KB.")
    if not isinstance(data.get("sha"), str) or not isinstance(data.get("content"), str):
        raise HTTPException(502, "Invalid repository file.")
    try:
        content=passages("repository.txt",base64.b64decode("".join(data["content"].split()), validate=True))
    except (ValueError,KeyError) as exc:
        raise HTTPException(502,"Invalid repository file.") from exc
    item=entry(db,book,"source",body.repo+"/"+body.path,{"passages":content,"git_sha":data["sha"]})
    db.commit()
    return item
