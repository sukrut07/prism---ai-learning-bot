from collections import Counter
from io import BytesIO
from pathlib import Path
import math
import re
from zipfile import ZipFile
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import select
from pypdf import PdfReader
from pptx import Presentation
from docx import Document
from .multimodal import audio_text, image_text
from openpyxl import load_workbook
from .db import database, items
from .notebooks import entry, notebook

router = APIRouter(prefix="/api/notebooks/{book}")
LIMIT = 5_000_000

def passages(name, raw):
    ext = Path(name).suffix.lower()
    if ext not in {".md", ".txt", ".csv", ".pdf", ".pptx", ".docx", ".png", ".webp", ".jpg", ".jpeg", ".mp3", ".wav", ".xlsx"}:
        raise HTTPException(415, "Unsupported source format.")
    try:
        if ext in {".docx", ".pptx", ".xlsx"}:
            with ZipFile(BytesIO(raw)) as archive:
                if sum(i.file_size for i in archive.infolist()) > 20_000_000:
                    raise ValueError("Oversized archive")
        if ext in (".jpg",".jpeg",".webp",".png"):
            sections=[("Image OCR",image_text(raw))]
        elif ext in (".mp3",".wav"):
            sections=[("Audio transcript",audio_text(raw,ext))]
        elif ext==".xlsx":
            workbook=load_workbook(BytesIO(raw),read_only=True,data_only=True)
            sections=[]
            try:
                for sheet in workbook:
                    if (sheet.max_row or 0)>5000 or (sheet.max_column or 0)>100:
                        raise HTTPException(413,"Use a sheet with at most 5,000 rows and 100 columns.")
                    sections.append((sheet.title,"\n".join(", ".join(str(v) if v is not None else "" for v in row) for row in sheet.values)))
            finally:
                workbook.close()
        elif ext == ".pdf":
            reader = PdfReader(BytesIO(raw))
            if reader.is_encrypted or len(reader.pages) > 100:
                raise ValueError("Unsupported PDF")
            sections = [(f"Page {i}", page.extract_text() or "") for i, page in enumerate(reader.pages, 1)]
        elif ext == ".docx":
            sections = [("Document", "\n".join(p.text for p in Document(BytesIO(raw)).paragraphs))]
        elif ext == ".pptx":
            sections = [(f"Slide {i}", "\n".join(s.text for s in slide.shapes if s.has_text_frame))
                        for i, slide in enumerate(Presentation(BytesIO(raw)).slides, 1)]
        else:
            text = raw.decode("utf-8-sig")
            if "\x00" in text:
                raise ValueError("Binary file")
            sections = [("Text", text)]
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422, "Cannot read this file. Use an unencrypted, text-based document.") from exc
    if sum(len(text) for _, text in sections) > 500_000:
        raise HTTPException(413, "Extracted text exceeds 500,000 characters.")
    result = []
    for location, text in sections:
        for offset in range(0, len(text), 1200):
            chunk = text[offset:offset+1200].strip()
            if chunk:
                result.append({"location": location, "text": chunk})
    if not result:
        raise HTTPException(422, "No readable text found. Scanned pages need OCR first.")
    return result

@router.post("/sources", status_code=201)
def upload(book: str, file: UploadFile = File(), owned=Depends(notebook), db=Depends(database)):
    raw = file.file.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise HTTPException(413, "The file limit is 5 MB.")
    title = Path(file.filename or "source").name
    row = entry(db, book, "source", title, {"passages": passages(title, raw)})
    db.commit()
    return row

def retrieve(db, book, query):
    words = set(re.findall(r"\w{3,}", query.lower())) - {"the","and","how","what","for","explain","does","are"}
    candidates = []
    for source in db.execute(select(items).where(items.c.book == book, items.c.kind == "source")).mappings():
        for i, passage in enumerate(source["content"]["passages"]):
            tokens = Counter(re.findall(r"\w+", passage["text"].lower()))
            score = sum(math.log1p(tokens[w]) for w in words)
            if score:
                candidates.append((score, dict(source=source["id"], index=i, title=source["title"], **passage)))
    return [v for _, v in sorted(candidates, key=lambda p: -p[0])[:5]]

@router.get("/sources/{source}/pdf")
def source_pdf(book:str, source:str, owned=Depends(notebook), db=Depends(database)):
    from fastapi.responses import Response
    from .media import pdf
    row=db.execute(select(items).where(items.c.book==book,items.c.id==source,items.c.kind=="source")).mappings().first()
    if not row:
        raise HTTPException(404,"Source not found.")
    sections=[{"heading":p["location"],"text":p["text"]} for p in row["content"]["passages"]]
    return Response(pdf(row["title"],sections),media_type="application/pdf",headers={
        "Content-Disposition":f'attachment; filename="study-{source}.pdf"'})


@router.post("/extract")
def extract_for_study(book: str, file: UploadFile = File(), owned=Depends(notebook)):
    """Preview study text without publishing a source in a shared notebook."""
    raw = file.file.read(LIMIT + 1)
    if len(raw) > LIMIT:
        raise HTTPException(413, "The file limit is 5 MB.")
    rows = passages(Path(file.filename or "notes.txt").name, raw)
    return {"text": "\n".join(row["text"] for row in rows)[:24000]}
