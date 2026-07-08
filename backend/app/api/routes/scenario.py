from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Borrower, Scenario, User
from app.schemas.common import ScenarioRequest
from app.services.scenario import apply_scenario, project_trend

router = APIRouter(prefix="/scenario", tags=["scenario"])


@router.post("/{borrower_id}/simulate")
def simulate(
    borrower_id: int,
    payload: ScenarioRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    b = db.get(Borrower, borrower_id)
    if not b:
        raise HTTPException(status_code=404, detail="Borrower not found")

    params = payload.model_dump(exclude={"save"})
    result = apply_scenario(b.features or {}, params)
    monthly_delta = (result["new_score"] - result["base_score"]) / 6
    result["future_trend"] = project_trend(result["new_score"], monthly_delta)

    if payload.save:
        scn = Scenario(
            borrower_id=borrower_id,
            created_by=user.id,
            params=params,
            result={k: v for k, v in result.items() if k != "future_trend"},
        )
        db.add(scn)
        db.commit()

    return result
