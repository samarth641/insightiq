from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import User
from app.services import portfolio as pf

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


@router.get("")
def portfolio_overview(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return {
        "kpis": pf.portfolio_kpis(db),
        "health": pf.category_distribution(db),
        "industry_risk": pf.industry_distribution(db),
        "region_risk": pf.regional_performance(db),
        "branch_ranking": pf.branch_performance(db),
        "monthly_trends": pf.monthly_trends(db),
        "recovery_pipeline": pf.recovery_pipeline(db),
        "top_emerging_risks": pf.top_emerging_risks(db, limit=8),
    }
