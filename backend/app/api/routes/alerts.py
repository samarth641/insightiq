from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Alert, Borrower, User
from app.schemas.common import AlertUpdate

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("")
def list_alerts(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
    priority: str | None = None,
    status: str | None = None,
    alert_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
):
    q = db.query(Alert, Borrower).join(Borrower, Borrower.id == Alert.borrower_id)
    if priority:
        q = q.filter(Alert.priority == priority)
    if status:
        q = q.filter(Alert.status == status)
    if alert_type:
        q = q.filter(Alert.alert_type == alert_type)

    total = q.count()
    q = q.order_by(Alert.severity.desc(), Alert.created_at.desc())
    rows = q.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "total": total,
        "page": page,
        "pages": (total + page_size - 1) // page_size,
        "items": [
            {
                "id": a.id,
                "borrower_id": a.borrower_id,
                "borrower_name": b.name,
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
            for a, b in rows
        ],
    }


@router.get("/summary")
def alert_summary(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    by_priority = dict(
        db.query(Alert.priority, func.count(Alert.id)).group_by(Alert.priority).all()
    )
    by_type = dict(
        db.query(Alert.alert_type, func.count(Alert.id)).group_by(Alert.alert_type).all()
    )
    return {
        "total": db.query(func.count(Alert.id)).scalar() or 0,
        "open": db.query(func.count(Alert.id)).filter(Alert.status == "open").scalar() or 0,
        "by_priority": [{"priority": k, "count": v} for k, v in by_priority.items()],
        "by_type": sorted(
            [{"type": k, "count": v} for k, v in by_type.items()],
            key=lambda x: x["count"],
            reverse=True,
        ),
    }


@router.patch("/{alert_id}")
def update_alert(
    alert_id: int,
    payload: AlertUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = payload.status
    db.commit()
    return {"id": alert.id, "status": alert.status}
