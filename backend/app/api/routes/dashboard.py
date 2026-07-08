from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Alert, Borrower, User
from app.services import portfolio
from app.services.explainer import executive_summary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/executive")
def executive_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    kpis = portfolio.portfolio_kpis(db)
    return {
        "kpis": kpis,
        "category_distribution": portfolio.category_distribution(db),
        "industry_distribution": portfolio.industry_distribution(db),
        "branch_performance": portfolio.branch_performance(db),
        "regional_performance": portfolio.regional_performance(db),
        "monthly_trends": portfolio.monthly_trends(db),
        "top_emerging_risks": portfolio.top_emerging_risks(db),
        "recovery_pipeline": portfolio.recovery_pipeline(db),
    }


@router.get("/executive/ai-summary")
def executive_ai_summary(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    kpis = portfolio.portfolio_kpis(db)
    return executive_summary(kpis)


@router.get("/rm")
def rm_dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Relationship-manager focused view."""
    base = db.query(Borrower)
    if user.branch_id:
        base = base.filter(Borrower.branch_id == user.branch_id)

    priority = (
        base.order_by(Borrower.current_score.desc()).limit(8).all()
    )
    deteriorating = (
        base.filter(Borrower.score_trend > 0)
        .order_by(Borrower.score_trend.desc())
        .limit(6)
        .all()
    )
    improving = (
        base.filter(Borrower.score_trend < 0)
        .order_by(Borrower.score_trend.asc())
        .limit(6)
        .all()
    )

    def card(b: Borrower) -> dict:
        return {
            "id": b.id,
            "name": b.name,
            "score": round(b.current_score, 1),
            "category": b.current_category,
            "trend": round(b.score_trend, 1),
        }

    recent_alerts = (
        db.query(Alert).order_by(Alert.created_at.desc()).limit(8).all()
    )
    return {
        "priority_customers": [card(b) for b in priority],
        "deteriorating": [card(b) for b in deteriorating],
        "improving": [card(b) for b in improving],
        "calls_required": [
            card(b) for b in priority if b.current_category in ("High Risk", "Critical")
        ],
        "recent_alerts": [
            {
                "id": a.id,
                "borrower_id": a.borrower_id,
                "title": a.title,
                "priority": a.priority,
                "created_at": a.created_at.isoformat(),
            }
            for a in recent_alerts
        ],
    }
