from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Alert, Borrower, Note, Recommendation, User
from app.schemas.common import NoteCreate
from app.services import profiles
from app.services.explainer import (
    borrower_risk_explanation,
    borrower_summary,
    rm_briefing,
)
from app.services.scenario import project_trend
from app.services.scoring import expected_loss, score_features

router = APIRouter(prefix="/borrowers", tags=["borrowers"])

_SORT_FIELDS = {
    "score": Borrower.current_score,
    "name": Borrower.name,
    "income": Borrower.annual_income,
    "created_at": Borrower.created_at,
}


def _borrower_card(b: Borrower) -> dict:
    return {
        "id": b.id,
        "external_id": b.external_id,
        "name": b.name,
        "occupation": b.occupation,
        "employment_type": b.employment_type,
        "annual_income": b.annual_income,
        "city": b.city,
        "industry": b.industry.name if b.industry else None,
        "branch": b.branch.name if b.branch else None,
        "region": b.region.name if b.region else None,
        "score": round(b.current_score, 1),
        "category": b.current_category,
        "probability_default": round(b.probability_default, 4),
        "trend": round(b.score_trend, 1),
        "outstanding": round(sum(l.outstanding for l in b.loans), 2),
    }


@router.get("")
def list_borrowers(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
    search: str | None = None,
    category: str | None = None,
    industry_id: int | None = None,
    branch_id: int | None = None,
    region_id: int | None = None,
    min_score: float | None = None,
    max_score: float | None = None,
    sort_by: str = "score",
    order: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    q = db.query(Borrower)
    if search:
        like = f"%{search}%"
        q = q.filter(or_(Borrower.name.ilike(like), Borrower.external_id.ilike(like)))
    if category:
        q = q.filter(Borrower.current_category == category)
    if industry_id:
        q = q.filter(Borrower.industry_id == industry_id)
    if branch_id:
        q = q.filter(Borrower.branch_id == branch_id)
    if region_id:
        q = q.filter(Borrower.region_id == region_id)
    if min_score is not None:
        q = q.filter(Borrower.current_score >= min_score)
    if max_score is not None:
        q = q.filter(Borrower.current_score <= max_score)

    total = q.count()
    col = _SORT_FIELDS.get(sort_by, Borrower.current_score)
    q = q.order_by(desc(col) if order == "desc" else asc(col))
    rows = q.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
        "items": [_borrower_card(b) for b in rows],
    }


def _get_borrower(db: Session, borrower_id: int) -> Borrower:
    b = db.get(Borrower, borrower_id)
    if not b:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return b


@router.get("/{borrower_id}")
def borrower_detail(
    borrower_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    b = _get_borrower(db, borrower_id)
    outstanding = round(sum(l.outstanding for l in b.loans), 2)
    result = score_features(b.features or {})
    drivers = result.top_drivers(6)

    recs = [
        {
            "id": r.id,
            "action": r.action,
            "priority": r.priority,
            "rationale": r.rationale,
            "status": r.status,
        }
        for r in b.recommendations
    ]
    alerts = [
        {
            "id": a.id,
            "type": a.alert_type,
            "title": a.title,
            "description": a.description,
            "priority": a.priority,
            "severity": a.severity,
            "confidence": a.confidence,
            "recommended_action": a.recommended_action,
            "status": a.status,
            "created_at": a.created_at.isoformat(),
        }
        for a in sorted(b.alerts, key=lambda x: x.severity, reverse=True)
    ]
    notes = [
        {
            "id": n.id,
            "author_name": n.author_name,
            "content": n.content,
            "created_at": n.created_at.isoformat(),
        }
        for n in sorted(b.notes, key=lambda x: x.created_at, reverse=True)
    ]

    return {
        "id": b.id,
        "external_id": b.external_id,
        "personal": {
            "name": b.name,
            "email": b.email,
            "phone": b.phone,
            "dob": b.dob.isoformat() if b.dob else None,
            "gender": b.gender,
            "occupation": b.occupation,
            "employment_type": b.employment_type,
            "annual_income": b.annual_income,
            "city": b.city,
            "address": b.address,
            "customer_since": b.customer_since.isoformat() if b.customer_since else None,
            "industry": b.industry.name if b.industry else None,
            "branch": b.branch.name if b.branch else None,
            "region": b.region.name if b.region else None,
        },
        "risk": {
            "score": result.score,
            "category": result.category,
            "probability_default": result.probability_default,
            "trend": round(b.score_trend, 1),
            "expected_loss": expected_loss(outstanding, result.probability_default),
            "drivers": drivers,
        },
        "loans": profiles.emi_timeline(b),
        "outstanding": outstanding,
        "series": profiles.monthly_series(db, b.id),
        "risk_timeline": profiles.risk_timeline(db, b.id),
        "future_prediction": project_trend(result.score, b.score_trend / 3 or 0.0),
        "alerts": alerts,
        "recommendations": recs,
        "notes": notes,
    }


@router.get("/{borrower_id}/ai-explanation")
def borrower_ai(
    borrower_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    b = _get_borrower(db, borrower_id)
    outstanding = round(sum(l.outstanding for l in b.loans), 2)
    result = score_features(b.features or {})
    drivers = result.top_drivers(5)
    recs = [{"action": r.action} for r in b.recommendations]
    ctx = {
        "name": b.name,
        "occupation": b.occupation,
        "score": result.score,
        "category": result.category,
        "probability_default": result.probability_default,
        "outstanding": outstanding,
        "loan_count": len(b.loans),
        "drivers": drivers,
        "recommendations": recs,
    }
    explanation = borrower_risk_explanation(ctx)
    return {
        "summary": borrower_summary(ctx),
        "risk_explanation": explanation["explanation"],
        "source": explanation["source"],
        "rm_briefing": rm_briefing(ctx),
    }


@router.post("/{borrower_id}/notes")
def add_note(
    borrower_id: int,
    payload: NoteCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _get_borrower(db, borrower_id)
    note = Note(
        borrower_id=borrower_id,
        author_id=user.id,
        author_name=user.full_name,
        content=payload.content,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return {
        "id": note.id,
        "author_name": note.author_name,
        "content": note.content,
        "created_at": note.created_at.isoformat(),
    }
