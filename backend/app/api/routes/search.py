from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Borrower, Branch, Industry, User

router = APIRouter(prefix="/search", tags=["search"])


@router.get("")
def global_search(
    q: str = Query(min_length=1),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    like = f"%{q}%"
    borrowers = (
        db.query(Borrower)
        .filter(or_(Borrower.name.ilike(like), Borrower.external_id.ilike(like)))
        .limit(8)
        .all()
    )
    branches = db.query(Branch).filter(Branch.name.ilike(like)).limit(5).all()
    industries = db.query(Industry).filter(Industry.name.ilike(like)).limit(5).all()
    return {
        "borrowers": [
            {
                "id": b.id,
                "name": b.name,
                "external_id": b.external_id,
                "category": b.current_category,
                "score": round(b.current_score, 1),
            }
            for b in borrowers
        ],
        "branches": [{"id": b.id, "name": b.name, "code": b.code} for b in branches],
        "industries": [{"id": i.id, "name": i.name} for i in industries],
    }
