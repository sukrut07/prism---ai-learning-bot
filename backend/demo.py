from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import insert
from reportlab.pdfgen.canvas import Canvas
from .auth import current
from .db import database, books
from .notebooks import entry
from .sources import passages

router=APIRouter(prefix="/api/notebooks")
from hashlib import sha256
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from .academy import graphs, templates, seed
from .db import study
from .learning import initialize


@router.get("/templates/graphs")
def preview():
    return graphs.public()


@router.get("/templates/ml")
def preview_ml():
    return templates["ml"].public()


@router.post("/demo")
def demo(template: str="graphs", user=Depends(current), db=Depends(database)):
    return provision(template,user,db)

def provision(template,user,db,commit=True):
    academy = templates.get(template)
    if not academy:
        raise HTTPException(404, "Template not found.")
    book = sha256(("academy:" + academy.id + ":" + user["id"]).encode()).hexdigest()[:32]
    existing = db.scalar(select(books.c.title).where(books.c.id == book, books.c.owner == user["id"]))
    if existing:
        return {"id": book, "title": existing}
    try:
        db.execute(insert(books).values(id=book, owner=user["id"], title=academy.title))
        if academy.id == "graphs":
            original_pdf(db, book)
        initialize(db, book, {"path": seed(db, book, academy), "demo": True})
        if commit:
            db.commit()
    except IntegrityError:
        if not commit:
            raise
        db.rollback()
        if not db.scalar(select(study.c.book).join(books).where(study.c.book == book, books.c.owner == user["id"])):
            raise
    return {"id": book, "title": academy.title}


def original_pdf(db, book):
    pdf=BytesIO()
    canvas=Canvas(pdf)
    for heading,lines in [
        ("Path weights",["A path is a sequence of edges. Its cost is the sum of their weights.",
                         "A route with two edges of weights 2 and 3 has cost 5."]),
        ("Dijkstra's algorithm",["Dijkstra finds shortest paths for nonnegative weights. Dijkstra uses relaxation.",
         "Initialize the source distance to zero and other distances to infinity.",
         "Settle the unvisited vertex with the smallest tentative distance.",
         "Relax its outgoing edges and repeat until the reachable vertices are settled."])]:
        canvas.drawString(60,760,heading)
        for i,line in enumerate(lines):
            canvas.drawString(60,720-i*22,line)
        canvas.showPage()
    canvas.save()
    entry(db,book,"source","Graph algorithms (demo).pdf",{"seed":True,"passages":passages("graphs.pdf",pdf.getvalue())})
