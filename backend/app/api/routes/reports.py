from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Borrower, User
from app.services import portfolio as pf

router = APIRouter(prefix="/reports", tags=["reports"])

_AVAILABLE = [
    {"type": "borrower", "title": "Borrower Report", "formats": ["pdf", "excel"]},
    {"type": "portfolio", "title": "Portfolio Report", "formats": ["pdf", "excel"]},
    {"type": "branch", "title": "Branch Report", "formats": ["pdf", "excel"]},
    {"type": "risk", "title": "Risk Report", "formats": ["pdf", "excel"]},
    {"type": "executive", "title": "Executive Report", "formats": ["pdf", "excel"]},
]


@router.get("")
def available_reports(_: User = Depends(get_current_user)):
    return {"reports": _AVAILABLE}


@router.get("/portfolio/data")
def portfolio_report_data(
    db: Session = Depends(get_db), _: User = Depends(get_current_user)
):
    """Structured payload the frontend renders to PDF/Excel client-side."""
    return {
        "kpis": pf.portfolio_kpis(db),
        "industry_risk": pf.industry_distribution(db),
        "branch_ranking": pf.branch_performance(db),
        "region_risk": pf.regional_performance(db),
        "category_distribution": pf.category_distribution(db),
    }
