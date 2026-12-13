from graphlib import TopologicalSorter
from pathlib import Path
from typing import Literal
from pydantic import BaseModel, Field, model_validator
from .artifacts import Section
from .notebooks import entry


class Question(BaseModel):
    prompt: str
    answer: int
    reason: str


class Challenge(BaseModel):
    task: str
    stdin: str
    expected: str
    code: dict[Literal["Python", "C++", "Java"], str]


class Lesson(BaseModel):
    id: str
    title: str
    requires: list[str]
    minutes: int = Field(gt=0)
    objective: str
    text: str
    example: str
    mistake: str
    simulation: Literal["BFS", "DFS", "Prim", "Dijkstra", "Heap", "Regression"]
    questions: list[Question] = Field(min_length=3)
    cards: list[tuple[str, str]]
    challenge: Challenge | None = None


class Resource(BaseModel):
    title: str
    url: str = Field(pattern=r"^https://(www\.youtube\.com/watch\?v=[\w-]{11}$|visualgo\.net/|opendsa\.cs\.vt\.edu/)")
    concepts: list[str]
    checked: str
    available: bool


class Artifact(BaseModel):
    kind: Literal["slides", "document", "diagram", "roadmap"]
    title: str
    concept: str
    sections: list[Section] = Field(min_length=1, max_length=40)


class Template(BaseModel):
    id: str
    version: int = Field(gt=0)
    title: str
    description: str
    subject: str
    difficulty: str
    provenance: str
    completion: str
    lessons: list[Lesson] = Field(min_length=1)
    resources: list[Resource]
    artifacts: list[Artifact]

    @model_validator(mode="after")
    def validate_graph(self):
        graph = {lesson.id: lesson.requires for lesson in self.lessons}
        refs = {a.concept for a in self.artifacts}
        refs.update(c for resource in self.resources for c in resource.concepts)
        if len(graph) != len(self.lessons) or refs - graph.keys():
            raise ValueError("Duplicate concept or missing resource target")
        if set(TopologicalSorter(graph).static_order()) != graph.keys():
            raise ValueError("Unknown prerequisite")
        return self

    def public(self):
        data = self.model_dump(exclude={"artifacts", "lessons"})
        data["lessons"] = [{**l.model_dump(exclude={"questions", "cards"}),
                            "questions": [q.prompt for q in l.questions]} for l in self.lessons]
        return data


templates = {}
for file in Path(__file__).with_name("templates").glob("*.json"):
    manifest = Template.model_validate_json(file.read_text())
    if manifest.id in templates:
        raise ValueError("Template identifiers must be unique")
    templates[manifest.id] = manifest
graphs = templates["graphs"]


def seed(db, book, template=graphs):
    sources = {}
    for lesson in template.lessons:
        passages = [{"location": heading, "text": text} for heading, text in [
            ("Explanation", lesson.text),
            ("Example", lesson.example), ("Watch for", lesson.mistake)]]
        row = entry(db, book, "source", lesson.title, {"passages": passages, "concept": lesson.id, "seed": True})
        sources[lesson.id] = row["id"]
    for artifact in template.artifacts:
        entry(db, book, artifact.kind, artifact.title, {
            "sections": [s.model_dump() for s in artifact.sections], "concept": artifact.concept,
            "seed": True, "source": sources[artifact.concept]})
    entry(db, book, "recall", template.title + " flashcards", {
        "cards": [card for lesson in template.lessons for card in lesson.cards], "seed": True})
    return template.public()

