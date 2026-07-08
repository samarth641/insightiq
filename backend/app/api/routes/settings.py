from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.config import settings as app_settings
from app.core.database import get_db
from app.models import Borrower, User
from app.schemas.common import ScoreConfig
from app.services.scoring import (
    DEFAULT_WEIGHTS,
    FEATURE_LABELS,
    score_features,
)

router = APIRouter(prefix="/settings", tags=["settings"])

# In-memory override of the engine weights (configurable scoring engine).
_active_weights: dict[str, float] = dict(DEFAULT_WEIGHTS)


@router.get("/scoring")
def get_scoring_config(_: User = Depends(get_current_user)):
    return {
        "weights": _active_weights,
        "labels": FEATURE_LABELS,
        "defaults": DEFAULT_WEIGHTS,
    }


@router.put("/scoring")
def update_scoring_config(
    payload: ScoreConfig,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("admin", "risk_officer", "executive")),
):
    """Update engine weights and re-score the entire portfolio."""
    global _active_weights
    _active_weights = {**DEFAULT_WEIGHTS, **payload.weights}

    updated = 0
    for b in db.query(Borrower).all():
        res = score_features(b.features or {}, _active_weights)
        b.current_score = res.score
        b.current_category = res.category
        b.probability_default = res.probability_default
        updated += 1
    db.commit()
    return {"updated": updated, "weights": _active_weights}


@router.get("/system")
def system_settings(_: User = Depends(get_current_user)):
    return {
        "app_name": app_settings.app_name,
        "ai_enabled": app_settings.ai_enabled,
        "openai_model": app_settings.openai_model if app_settings.ai_enabled else None,
        "model_version": "1.0.0",
        "database": "mysql" if (app_settings.database_url or "").startswith("mysql") else "sqlite",
    }
