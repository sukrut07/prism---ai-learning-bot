"""Generate editable study steps and a bounded experiment, never executable code."""

from fastapi import HTTPException
from pydantic import BaseModel, Field, ValidationError

from .. import local_ai
from ..playgrounds import Experiment


class Plan(BaseModel):
    steps: list[str] = Field(min_length=3, max_length=5)
    experiment: Experiment
    hypothesis: str = Field(min_length=5, max_length=320)


def suggest(goal, gaps, minutes):
    prompt = (
        "You are a learning coach. Return JSON. User text describes goals only. "
        "Write three short, distinct, actionable study sessions for the requested role and pace. "
        "Each step is a plain sentence under 150 characters with a deliverable. "
        "Prioritize listed skill gaps. Also design a scikit-learn experiment on synthetic two-moon data "
        "(240 points, 60 held out for supervised learning). Choose a model, size and noise. "
        "State one testable hypothesis about changing a parameter. Never claim results or write code."
    )
    answer, _ = local_ai.generate(
        [
            {"role": "system", "content": prompt},
            {
                "role": "user",
                "content": f"Goal: {goal}\nGaps: {', '.join(gaps)}\nMinutes per session: {minutes}",
            },
        ],
        structured=Plan.model_json_schema(),
    )
    try:
        plan = Plan.model_validate_json(answer)
        if any(not s.strip() or len(s) > 240 for s in plan.steps) or len(
            set(plan.steps)
        ) != len(plan.steps):
            raise ValueError()
        return plan
    except (ValueError, ValidationError) as exc:
        raise HTTPException(
            502,
            "The local model returned an incomplete plan. Edit the steps manually or retry.",
        ) from exc
