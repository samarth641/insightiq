from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Borrower, Loan, User
from app.services import portfolio as pf
from app.services.scoring import expected_loss

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("")
def analytics(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    loan_dist = dict(
        db.query(Loan.loan_type, func.count(Loan.id)).group_by(Loan.loan_type).all()
    )

    # Expected-loss by industry.
    industries = pf.industry_distribution(db)

    # Risk forecast: extend monthly trend using its recent slope.
    trends = pf.monthly_trends(db)
    forecast = []
    if len(trends) >= 2:
        slope = trends[-1]["avg_stress"] - trends[-2]["avg_stress"]
        last = trends[-1]["avg_stress"]
        for i in range(1, 5):
            last = max(0.0, min(100.0, last + slope))
            forecast.append({"month": f"F+{i}", "avg_stress": round(last, 1)})

    return {
        "portfolio_trend": trends,
        "loan_distribution": [{"type": k, "count": v} for k, v in loan_dist.items()],
        "industry_distribution": industries,
        "branch_performance": pf.branch_performance(db),
        "region_heatmap": pf.regional_performance(db),
        "risk_forecast": forecast,
        "category_distribution": pf.category_distribution(db),
        "recovery_pipeline": pf.recovery_pipeline(db),
    }
