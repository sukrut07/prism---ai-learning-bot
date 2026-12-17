"""Extractive study help, with no provider request or generated claims."""

import re

from .academy import templates
from .skills import READINGS


def library():
    for template in templates.values():
        for lesson in template.lessons:
            yield dict(
                kind="Academy",
                label=f"{template.title} · {lesson.title}",
                text=" ".join([lesson.text, lesson.example, lesson.mistake]),
            )
    for topic, readings in READINGS.items():
        for i, text in enumerate(readings, 1):
            yield dict(kind="Academy", label=f"{topic} essentials · {i}", text=text)


def lookup(question, refs):
    passages = []
    for ref in refs:
        for line in re.split(r"(?<=[.!?])\s+|\n+", ref["text"]):
            if line.strip():
                passages.append((ref, line.strip()))
    if passages:
        # Keep the scientific stack off the API cold-start path.
        from sklearn.feature_extraction.text import TfidfVectorizer

        vectorizer = TfidfVectorizer(strip_accents="unicode", stop_words="english", ngram_range=(1, 2))
        try:
            matrix = vectorizer.fit_transform([line for _, line in passages])
        except ValueError:
            passages = []
    if not passages:
        return {"answer": "No readable passages here yet. Add a source or search the Academy.", "sources": []}
    scores = (matrix @ vectorizer.transform([question]).T).toarray().ravel()
    selected = []
    lines = []
    for i in scores.argsort()[::-1]:
        ref, line = passages[i]
        if scores[i] <= 0 or ref in selected:
            continue
        selected.append(ref)
        lines.append(f"{line[:600]} [{len(selected)}]")
        if len(lines) == 3:
            break
    if not lines:
        return {
            "answer": "No matching passage found. Try a term from your reading or a different source.",
            "sources": [],
        }
    return {"answer": "\n\n".join(lines), "sources": selected}
