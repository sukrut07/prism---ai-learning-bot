"""Typed, inert Canvas content. Execution and links come only from server tools."""
from typing import Annotated, Literal
from pydantic import BaseModel, Field, FiniteFloat, model_validator


class Text(BaseModel):
    type: Literal["text"]
    text: str = Field(min_length=1, max_length=4000)


class Equation(Text):
    type: Literal["equation"]


class Code(Text):
    type: Literal["code"]
    language: str = Field(max_length=40)


class Table(BaseModel):
    type: Literal["table"]
    headings: list[str] = Field(min_length=1, max_length=12)
    rows: list[list[str]] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def rectangular(self):
        if any(len(row) != len(self.headings) for row in self.rows):
            raise ValueError("Column count mismatch")
        return self


class Chart(BaseModel):
    type: Literal["chart"]
    values: dict[str, FiniteFloat] = Field(min_length=1, max_length=20)


class Simulation(BaseModel):
    type: Literal["simulation"]
    algorithm: Literal["Dijkstra", "Prim", "BFS", "DFS", "Heap", "Regression"]


class Recall(BaseModel):
    type: Literal["flashcard"]
    front: str = Field(min_length=1, max_length=500)
    back: str = Field(min_length=1, max_length=1200)


class Quiz(Recall):
    type: Literal["quiz"]


class Action(BaseModel):
    type: Literal["action"]
    feature: Literal["sources", "notes", "studio", "aid", "practice", "revision", "roadmap"]


class ConceptGraph(BaseModel):
    type: Literal["concepts"]
    concepts: list[str] = Field(min_length=2, max_length=12)


Block = Annotated[Text | Equation | Code | Table | Chart | Simulation | Recall | Quiz | Action | ConceptGraph,
                  Field(discriminator="type")]


class Interactive(BaseModel):
    blocks: list[Block] = Field(min_length=1, max_length=12)

