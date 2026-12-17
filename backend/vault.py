"""Private notebook attachments are never included in shared materials or AI prompts."""
import base64
from typing import Literal
from urllib.parse import quote
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from sqlalchemy import delete, insert, select
from .db import database, studio_data
from .notebooks import notebook

router = APIRouter(prefix="/api/notebooks/{book}/vault")


@router.post("", status_code=201)
def upload(book: str, category: Literal["Certificate", "Paper", "Report", "Notes"] = Form(),
           file: UploadFile = File(), owned=Depends(notebook), db=Depends(database)):
    payload = file.file.read(5_000_001)
    if not payload or len(payload) > 5_000_000:
        raise HTTPException(413, "Choose a nonempty file up to 5 MB.")
    key = "file-" + uuid4().hex[:24]
    content = dict(name=(file.filename or "document")[:160], category=category, size=len(payload),
                   data=base64.b64encode(payload).decode("ascii"))
    db.execute(insert(studio_data).values(book=book, kind=key, revision=1, content=content))
    db.commit()
    return {"id": key}


@router.get("")
def documents(book: str, owned=Depends(notebook), db=Depends(database)):
    c = studio_data.c
    return db.execute(select(c.kind.label("id"), c.content["name"].as_string().label("name"),
        c.content["category"].as_string().label("category"), c.content["size"].as_integer().label("size"))
        .where(c.book == book, c.kind.like("file-%"))).mappings().all()


def document(book, key):
    c = studio_data.c
    return (c.book == book) & (c.kind == key) & c.kind.like("file-%")


@router.get("/{key}")
def download(book: str, key: str, owned=Depends(notebook), db=Depends(database)):
    content = db.scalar(select(studio_data.c.content).where(document(book, key)))
    if not content:
        raise HTTPException(404, "Document not found.")
    return Response(base64.b64decode(content["data"]), media_type="application/octet-stream",
        headers={"Content-Disposition": "attachment; filename*=UTF-8''" + quote(content["name"], safe="")})


@router.delete("/{key}")
def remove(book: str, key: str, owned=Depends(notebook), db=Depends(database)):
    result = db.execute(delete(studio_data).where(document(book, key)))
    if not result.rowcount:
        raise HTTPException(404, "Document not found.")
    db.commit()
    return {"deleted": True}
