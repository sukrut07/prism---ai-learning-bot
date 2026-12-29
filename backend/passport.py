"""Phone and print presentation of opt-in evidence. No private notebook titles or content."""

from html import escape
from sqlalchemy import select
from fastapi.responses import HTMLResponse
from .db import books, study


def coverage(db, owner, nodes, extended):
    rows = []
    for name, node in nodes.items():
        score = node["score"]
        if not score and not extended:
            continue
        status = "Evidence recorded"
        if extended:
            if node["recovery"] or node["retry"]:
                status = "Needs practice"
            elif not score:
                status = "Not assessed"
            elif score == 100:
                status = "All checks complete"
        rows.append(f"""<article><b>{escape(name)}</b> · {status} <strong>{score}%</strong>
        <div class="track"><div style="width:{score}%"></div></div>
        <small>{node["checks"]}/3 topic checks · {len(node["labs"])} labs · {node["academy"]} Academy concepts</small></article>""")
    summary = ""
    if extended:
        sessions = reviews = seconds = 0
        for data in db.scalars(
            select(study.c.data).join(books).where(books.c.owner == owner)
        ):
            if data.get("archive") or data.get("demo"):
                continue
            reviews += len(data.get("reviewed", {}))
            for session in data.get("sessions", {}).values():
                sessions += 1
                seconds += session["seconds"]
        summary = f"""<h2>Learning experience</h2><section>
        <div><b>{seconds // 3600}h {seconds // 60 % 60}m</b>Focus logged</div>
        <div><b>{sessions}</b>Sessions</div><div><b>{reviews}</b>Lessons reviewed</div></section>
        <p>Student-recorded activity in active personal notebooks. This measures study time only. Unassessed topics indicate missing evidence.</p>"""
    return (
        summary
        + "<h2>Skill DNA · evidence coverage</h2>"
        + ("".join(rows) or "<p>No earned checks yet.</p>")
    )


def render(name, demo, details, parts):
    banner = (
        "<p class='demo'>Demo profile · Includes simulated practice. For demonstration only.</p>"
        if demo
        else ""
    )
    return HTMLResponse(
        f"""<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
    <title>PRISM · Learning résumé</title><style>
    *{{box-sizing:border-box}}body{{margin:auto;padding:18px;max-width:46rem;font:16px/1.5 system-ui;color:#181724;background:#faf9f4;overflow-wrap:anywhere}}
    header,section,article{{border:2px solid;border-radius:14px;padding:16px;background:white;margin:10px 0;break-inside:avoid}}
    header{{background:linear-gradient(125deg,#d6c7ff,#b3a2ff);box-shadow:4px 4px}}h1{{margin:8px 0;line-height:1.1}}
    h2{{font-size:1.18rem;margin-top:28px}}strong,.demo{{background:#dbfa75;padding:2px 5px}}
    section{{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between}}section b{{display:block;font-size:1.35rem}}
    .track{{height:14px;background:#eeeaf5;margin:9px 0;border-radius:8px;overflow:hidden}}
    .track div{{height:100%;background:repeating-linear-gradient(-45deg,#6545be 0 6px,#9877ef 6px 9px);transform-origin:left}}
    @media(prefers-reduced-motion:no-preference){{.track div{{animation:grow .65s ease-out}}@keyframes grow{{from{{transform:scaleX(0)}}}}}}
    li{{break-inside:avoid}}small,footer{{color:#4f4e5b}}footer{{border-top:1px solid;padding:14px 0}}</style>
    <header><b>PRISM / LEARNING RÉSUMÉ</b><h1>{escape(name)}</h1>{banner}Live account record · First passing dates in UTC</header>
    {details}{"".join(parts)}<footer>Only listed lab passes represent private runner checks. Skill DNA measures practice coverage.
    These unproctored exercises cannot verify identity, authorship, employment or certification. Reopen this link to check current evidence.</footer></html>""",
        headers={
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        },
    )


def portfolio(record, token=None, demo=False):
    """Render only the frozen consent snapshot, never live account data."""
    dark = record["theme"] == "Developer Dark"
    academic = record["theme"] == "Academic Research"
    name = record.get("name","PRISM learner")
    parts = [f'<header><small>PRISM / SKILL PASSPORT</small><h1>{escape(name)}</h1>']
    if demo:
        parts.append('<b>Demo profile · simulated evidence</b>')
    for key in ["bio","contact","github","linkedin"]:
        if key in record:
            text=escape(record[key])
            parts.append(f'<p><a href="{text}">{text}</a></p>' if key in ("github","linkedin") else f'<p>{text}</p>')
    parts.append('</header>')
    for key in ["education","experience","certifications","achievements"]:
        if key in record:
            parts.append(f'<article><h2>{key.title()} · self-reported</h2><p>{escape(record[key])}</p></article>')
    if "seconds" in record:
        parts.append(f'<article><h2>Independent study</h2>{record["seconds"]/3600:.2f} hours logged · {record["active"]} active days<p>Recorded time does not establish proficiency.</p></article>')
        if record["trend"]:
            bars="".join(f'<span style="display:inline-block;margin:2px;background:currentColor;width:12px;height:{round(50*v/max(record["trend"]))}px"></span>' for v in record["trend"])
            parts.append(f'<p>Last {len(record["trend"])} logged days</p>{bars}')
    for skill in record["skills"]:
        parts.append(f'<article><h2>{escape(skill["name"])} · {escape(skill["status"])}</h2>{skill["checks"]}/3 Skill DNA levels passed')
        for e in skill["events"]:
            parts.append(f'<p>{e["date"]} · {escape(e["method"])} · {"Passed" if e["correct"] else "Review needed"}</p>')
        if skill["labs"]:
            parts.append('<p>Private runner cases passed · '+escape(", ".join(skill["labs"]))+'</p>')
        parts.append('</article>')
    for p in record["projects"]:
        parts.append(f'<article><h2>{escape(p["title"])}</h2><b>{escape(p["stack"])}</b><p>{escape(p["description"])}</p><p>Declared contribution · {escape(p["contribution"])}</p>')
        for k in ["repo","live"]:
            if p[k]:
                parts.append(f'<a href="{escape(p[k])}">{k.title()} ↗</a> ')
        d=p["defense"]
        if d:
            from .launchpad.evidence import day
            parts.append(f'<p>{day(d["time"])} · {escape(d["rubric"])} · {d["score"]}% across {d["count"]} questions · revision {escape(d["sha"])}</p>')
        parts.append('</article>')
    if record.get("resume"):
        parts.append(f'<a href="/api/launchpad/verify/{escape(token)}/resume">Download approved résumé (PDF)</a>' if token else '<p>Selected résumé will be downloadable in full.</p>')
    return HTMLResponse(f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
    <title>{escape(name)} · PRISM</title><style>
    body{{max-width:46rem;margin:5vh auto;padding:18px;font:17px/1.6 {"Georgia" if academic else "system-ui"};
    background:{"#101827" if dark else "#faf9f5"};color:{"#eff4ff" if dark else "#192338"};overflow-wrap:anywhere}}
    header,article{{padding:20px 0;border-top:4px solid {record["color"]}}}h1{{font-size:clamp(32px,6vw,55px);margin:10px 0}}
    h2{{font-size:21px}}a{{color:inherit}}p{{white-space:pre-wrap}}footer{{margin:24px 0;font-size:14px}}
    </style><main>{"".join(parts)}</main><footer>Student-approved snapshot · PRISM checks are unproctored. They measure specific exercises and cannot establish identity, authorship, employment or certification. Résumé content is student supplied.</footer></html>""",
    headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"})
