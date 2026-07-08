from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import Branch, Industry, Region, User

router = APIRouter(prefix="/meta", tags=["meta"])


@router.get("/branches")
def branches(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": b.id, "name": b.name, "code": b.code, "city": b.city, "region_id": b.region_id}
        for b in db.query(Branch).all()
    ]


@router.get("/regions")
def regions(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": r.id, "name": r.name, "code": r.code, "risk_index": r.risk_index}
        for r in db.query(Region).all()
    ]


@router.get("/industries")
def industries(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": i.id, "name": i.name, "risk_weight": i.risk_weight}
        for i in db.query(Industry).all()
    ]
