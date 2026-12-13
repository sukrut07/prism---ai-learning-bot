from io import BytesIO
from html import escape
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from pptx import Presentation
from pptx.util import Inches
from docx import Document
from .media import pdf, render_media, render_slide
from .db import database, items
from .notebooks import notebook, entry

router = APIRouter(prefix="/api/notebooks/{book}/artifacts")

class Section(BaseModel):
    heading: str = Field(min_length=1, max_length=180)
    text: str = Field(max_length=2000)

class Draft(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    sections: list[Section] = Field(min_length=1, max_length=40)
    revision: int = Field(default=1, ge=1)

class Make(BaseModel):
    kind: Literal["slides","document","diagram","audio","video"]
    source: str

@router.post("")
def create(book: str, body: Make, owned=Depends(notebook), db=Depends(database)):
    source = db.execute(select(items).where(items.c.id == body.source, items.c.book == book, items.c.kind == "source")).mappings().first()
    if not source:
        raise HTTPException(404,"Select a source in this notebook.")
    sections = []
    for i, p in enumerate(source["content"]["passages"][:20]):
        sections.append({"heading":f'{p["location"]} · {i+1}',"text":p["text"][:1000]})
    row = entry(db,book,body.kind,source["title"],{"sections":sections,"source":source["id"]})
    db.commit()
    return row

def find(db, book, key):
    row = db.execute(select(items).where(items.c.id == key, items.c.book == book,
        items.c.kind.in_(["slides","document","diagram","roadmap","audio","video"]))).mappings().first()
    if not row:
        raise HTTPException(404,"Artifact not found.")
    return row

@router.put("/{key}")
def edit(book: str, key: str, body: Draft, owned=Depends(notebook), db=Depends(database)):
    row = find(db, book, key)
    content = {**row["content"], "sections":[s.model_dump() for s in body.sections]}
    changed = db.execute(update(items).where(items.c.id == key, items.c.revision == body.revision)
        .values(title=body.title,content=content,revision=body.revision+1))
    if changed.rowcount != 1:
        raise HTTPException(409,"A newer version exists. Reload the notebook before editing.")
    entry(db, book, "version",row["title"],{"artifact":key,"revision":body.revision,"snapshot":row["content"]})
    db.commit()
    return {"revision":body.revision+1}

@router.get("/{key}/export")
def export(book: str, key: str, format: Literal["native","pdf","png"]="native", owned=Depends(notebook), db=Depends(database)):
    row = find(db, book, key)
    sections = row["content"]["sections"]
    buffer = BytesIO()
    if format=="pdf":
        ext,mime="pdf","application/pdf"
        buffer.write(pdf(row["title"],sections))
    elif format=="png":
        ext,mime="png","image/png"
        render_slide(row["title"],sections[0]).save(buffer,format="PNG")
    elif row["kind"] in ("audio","video"):
        video=row["kind"]=="video"
        ext,mime=("mp4","video/mp4") if video else ("wav","audio/wav")
        buffer.write(render_media(row["title"],sections,video))
    elif row["kind"] == "slides":
        deck = Presentation()
        for s in sections:
            slide = deck.slides.add_slide(deck.slide_layouts[1])
            slide.shapes.title.text = s["heading"]
            slide.placeholders[1].text = s["text"]
            slide.notes_slide.notes_text_frame.text = row["title"]
        deck.save(buffer)
        ext, mime = "pptx","application/vnd.openxmlformats-officedocument.presentationml.presentation"
    elif row["kind"] == "diagram":
        parts = []
        for i,s in enumerate(sections):
            y = 20 + 80*i
            if i:
                parts.append(f'<path d="M200 {y-34}v34" stroke="black"/>')
            parts.append(f'<g><title>{escape(s["text"])}</title><rect x="10" y="{y}" width="380" height="46" rx="4" fill="#ddd1fc" stroke="#171717"/><text x="200" y="{y+28}" text-anchor="middle">{escape(s["heading"][:45])}</text></g>')
        buffer.write((f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 {len(sections)*80}">'+''.join(parts)+'</svg>').encode())
        ext, mime = "svg","image/svg+xml"
    else:
        doc = Document()
        doc.add_heading(row["title"],0)
        for s in sections:
            doc.add_heading(s["heading"],1)
            doc.add_paragraph(s["text"])
        doc.save(buffer)
        ext, mime = "docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return Response(buffer.getvalue(),media_type=mime,headers={"Content-Disposition":f'attachment; filename="prism-{key}.{ext}"'})


@router.post("/{key}/copy")
def copy_artifact(book: str, key: str, owned=Depends(notebook), db=Depends(database)):
    old = find(db, book, key)
    row = entry(db, book, old["kind"], old["title"][:110]+" · copy", old["content"])
    db.commit()
    return row
