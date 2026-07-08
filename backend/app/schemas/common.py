from typing import Optional

from pydantic import BaseModel, Field


class NoteCreate(BaseModel):
    content: str = Field(min_length=1, max_length=4000)


class ScenarioRequest(BaseModel):
    salary_change_pct: float = 0
    business_change_pct: float = 0
    interest_rate_change_pct: float = 0
    emi_reduction_pct: float = 0
    tenure_extension_pct: float = 0
    save: bool = False


class ScoreConfig(BaseModel):
    weights: dict[str, float]


class RecommendationUpdate(BaseModel):
    status: str


class AlertUpdate(BaseModel):
    status: str
