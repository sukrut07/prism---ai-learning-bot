from io import BytesIO
from uuid import uuid4
from fastapi import APIRouter, Depends
from sqlalchemy import insert
from reportlab.pdfgen.canvas import Canvas
from .auth import current
from .db import database, books
from .notebooks import entry
from .sources import passages

router=APIRouter(prefix="/api/notebooks")
@router.post("/demo")
def demo(user=Depends(current), db=Depends(database)):
    book=uuid4().hex
    title="Data Structures & Algorithms (demo)"
    db.execute(insert(books).values(id=book,owner=user["id"],title=title))
    pdf=BytesIO()
    canvas=Canvas(pdf)
    for heading,lines in [
        ("Path weights",["A path is a sequence of edges. Its cost is the sum of their weights.",
                         "A route with two edges of weights 2 and 3 has cost 5."]),
        ("Dijkstra's algorithm",["Dijkstra finds shortest paths from one source for nonnegative edge weights.",
         "Initialize the source distance to zero and other distances to infinity.",
         "Settle the unvisited vertex with the smallest tentative distance.",
         "Relax its outgoing edges and repeat until the reachable vertices are settled."])]:
        canvas.drawString(60,760,heading)
        for i,line in enumerate(lines):
            canvas.drawString(60,720-i*22,line)
        canvas.showPage()
    canvas.save()
    entry(db,book,"source","Graph algorithms (demo).pdf",{"passages":passages("graphs.pdf",pdf.getvalue())})
    db.commit()
    return {"id":book,"title":title}
