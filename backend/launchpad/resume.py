"""Render structured text only. No user TeX, shell, file reads or network requests."""

from html import escape
from base64 import b64decode, b64encode
from pypdf import PdfReader
from . import tex as launch_tex
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
from fastapi import HTTPException, Response
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing

ESCAPES = dict(
    zip(
        "\\{}$&#%_^~",
        [
            r"\textbackslash{}",
            r"\{",
            r"\}",
            r"\$",
            r"\&",
            r"\#",
            r"\%",
            r"\_",
            r"\textasciicircum{}",
            r"\textasciitilde{}",
        ],
    )
)


def tex(text):
    return "".join(ESCAPES.get(c, c) for c in text)


def single_column(doc):
    font = {
        "Roman": "lmroman10",
        "Sans": "lmsans10",
        "Mono": "lmmono10",
    }[doc.get("font", "Roman")]
    lines = [
        r"\documentclass[10pt]{article}",
        r"\usepackage[margin=" + str(doc.get("margin", 18)) + "mm]{geometry}",
        r"\usepackage{fontspec}",
        r"\setmainfont{" + font + r"-regular.otf}[BoldFont=lmroman10-bold.otf]",
        r"\pagestyle{empty}",
        r"\setlength{\parindent}{0pt}",
        r"\begin{document}",
        r"{\LARGE\bfseries " + tex(doc["name"]) + r"}\par",
    ]
    for section in doc["sections"]:
        lines.append(r"\section*{" + tex(section["title"]) + "}")
        lines.extend(tex(line) + r"\par" for line in section["text"].splitlines())
    if doc.get("verify"):
        lines.insert(1, r"\usepackage{qrcode}")
        lines.append(r"\qrcode{" + doc["verify"] + "}")
    return ("\n".join(lines + [r"\end{document}"]) + "\n").encode()


def pdf(doc):
    buf = BytesIO()
    styles = getSampleStyleSheet()
    styles["BodyText"].fontName = {
        "Roman": "Times-Roman",
        "Sans": "Helvetica",
        "Mono": "Courier",
    }[doc.get("font", "Roman")]
    flow = [Paragraph(escape(doc["name"]), styles["Title"])]
    for section in doc["sections"]:
        flow.append(Paragraph(escape(section["title"]), styles["Heading2"]))
        for line in section["text"].splitlines():
            flow.extend([Paragraph(escape(line), styles["BodyText"]), Spacer(1, 3)])
    if doc.get("verify"):
        drawing = Drawing(90, 90)
        drawing.add(QrCodeWidget(doc["verify"]))
        flow.append(drawing)
    margin = doc.get("margin", 18) * 72 / 25.4
    document = SimpleDocTemplate(
        buf,
        pagesize=A4,
        topMargin=margin,
        bottomMargin=margin,
        leftMargin=margin,
        rightMargin=margin,
    )
    document.build(flow)
    if doc.get("style") == "One-page placement" and document.page > 1:
        raise HTTPException(
            422,
            "This draft exceeds one page. Shorten sections or select a detailed CV.",
        )
    return buf.getvalue()


def prepare(doc):
    compiled = launch_tex.render(single_column(doc))
    if compiled and len(compiled) <= 262144:
        if (
            doc["style"] == "One-page placement"
            and len(PdfReader(BytesIO(compiled)).pages) > 1
        ):
            raise HTTPException(
                422,
                "The compiled résumé exceeds one page. Shorten it or select an academic CV.",
            )
        doc["compiled"] = b64encode(compiled).decode("ascii")
        doc["renderer"] = "XeLaTeX"
    else:
        pdf(doc)
        doc["renderer"] = "Text PDF"


def download(doc, fmt):
    if fmt == "pdf":
        body = b64decode(doc["compiled"]) if doc.get("compiled") else pdf(doc)
        mime = "application/pdf"
    elif fmt == "tex":
        body = single_column(doc)
        mime = "application/x-tex"
    elif fmt == "zip":
        buf = BytesIO()
        with ZipFile(buf, "w", ZIP_DEFLATED) as archive:
            archive.writestr("main.tex", single_column(doc))
            archive.writestr(
                "README.txt",
                "Select XeLaTeX on Overleaf. Adjust fonts for other scripts.",
            )
        body = buf.getvalue()
        mime = "application/zip"
    else:
        raise HTTPException(404, "Unknown export format.")
    return Response(
        body,
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="prism.{fmt}"',
            "Cache-Control": "no-store",
        },
    )
