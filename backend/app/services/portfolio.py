"""Portfolio-level aggregation used by dashboard / portfolio / analytics."""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Alert, Borrower, Branch, Industry, Loan, Region, RiskScore
from app.services.scoring import CATEGORY_ORDER, expected_loss

_LGD = 0.45


def portfolio_kpis(db: Session) -> dict:
    total_borrowers = db.query(func.count(Borrower.id)).scalar() or 0
    total_loans = db.query(func.count(Loan.id)).scalar() or 0
    portfolio_value = db.query(func.coalesce(func.sum(Loan.outstanding), 0.0)).scalar() or 0.0
    avg_stress = db.query(func.coalesce(func.avg(Borrower.current_score), 0.0)).scalar() or 0.0

    high_risk = (
        db.query(func.count(Borrower.id))
        .filter(Borrower.current_category == "High Risk")
        .scalar()
        or 0
    )
    critical = (
        db.query(func.count(Borrower.id))
        .filter(Borrower.current_category == "Critical")
        .scalar()
        or 0
    )

    # Expected NPA exposure = sum(outstanding * PD * LGD) per borrower.
    rows = db.query(Borrower.probability_default, Borrower.id).all()
    exposure_by_borrower = dict(
        db.query(Loan.borrower_id, func.sum(Loan.outstanding))
        .group_by(Loan.borrower_id)
        .all()
    )
    expected_npa = 0.0
    for pd, bid in rows:
        expected_npa += (exposure_by_borrower.get(bid, 0.0) or 0.0) * (pd or 0.0) * _LGD

    since = datetime.now(timezone.utc) - timedelta(days=1)
    todays_alerts = (
        db.query(func.count(Alert.id)).filter(Alert.created_at >= since).scalar() or 0
    )

    return {
        "portfolio_value": round(portfolio_value, 2),
        "total_loans": total_loans,
        "total_borrowers": total_borrowers,
        "avg_stress": round(avg_stress, 1),
        "high_risk": high_risk,
        "critical": critical,
        "expected_npa": round(expected_npa, 2),
        "todays_alerts": todays_alerts,
    }


def category_distribution(db: Session) -> list[dict]:
    rows = (
        db.query(Borrower.current_category, func.count(Borrower.id))
        .group_by(Borrower.current_category)
        .all()
    )
    counts = {c: n for c, n in rows}
    return [{"category": c, "count": counts.get(c, 0)} for c in CATEGORY_ORDER]


def industry_distribution(db: Session) -> list[dict]:
    rows = (
        db.query(
            Industry.name,
            func.count(Borrower.id),
            func.avg(Borrower.current_score),
            func.sum(Loan.outstanding),
        )
        .join(Borrower, Borrower.industry_id == Industry.id)
        .outerjoin(Loan, Loan.borrower_id == Borrower.id)
        .group_by(Industry.name)
        .all()
    )
    out = [
        {
            "industry": name,
            "borrowers": cnt,
            "avg_stress": round(avg or 0, 1),
            "exposure": round(exp or 0, 2),
        }
        for name, cnt, avg, exp in rows
    ]
    out.sort(key=lambda x: x["avg_stress"], reverse=True)
    return out


def branch_performance(db: Session) -> list[dict]:
    rows = (
        db.query(
            Branch.name,
            Region.name,
            func.count(Borrower.id),
            func.avg(Borrower.current_score),
        )
        .join(Borrower, Borrower.branch_id == Branch.id)
        .join(Region, Region.id == Branch.region_id)
        .group_by(Branch.name, Region.name)
        .all()
    )
    out = [
        {
            "branch": bname,
            "region": rname,
            "borrowers": cnt,
            "avg_stress": round(avg or 0, 1),
        }
        for bname, rname, cnt, avg in rows
    ]
    out.sort(key=lambda x: x["avg_stress"])
    return out


def regional_performance(db: Session) -> list[dict]:
    rows = (
        db.query(
            Region.name,
            func.count(Borrower.id),
            func.avg(Borrower.current_score),
        )
        .join(Borrower, Borrower.region_id == Region.id)
        .group_by(Region.name)
        .all()
    )
    return sorted(
        [
            {"region": name, "borrowers": cnt, "avg_stress": round(avg or 0, 1)}
            for name, cnt, avg in rows
        ],
        key=lambda x: x["avg_stress"],
        reverse=True,
    )


def monthly_trends(db: Session, months: int = 12) -> list[dict]:
    """Average score & alert volume per month from the RiskScore history."""
    rows = db.query(RiskScore.scored_at, RiskScore.score).all()
    by_month: dict[str, list[float]] = defaultdict(list)
    for scored_at, score in rows:
        mk = scored_at.strftime("%Y-%m")
        by_month[mk].append(score)

    alert_rows = db.query(Alert.created_at).all()
    alerts_by_month: dict[str, int] = defaultdict(int)
    for (created,) in alert_rows:
        alerts_by_month[created.strftime("%Y-%m")] += 1

    keys = sorted(by_month.keys())[-months:]
    return [
        {
            "month": k,
            "avg_stress": round(sum(by_month[k]) / len(by_month[k]), 1),
            "alerts": alerts_by_month.get(k, 0),
        }
        for k in keys
    ]


def top_emerging_risks(db: Session, limit: int = 6) -> list[dict]:
    rows = (
        db.query(Borrower)
        .filter(Borrower.score_trend > 0)
        .order_by(Borrower.score_trend.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": b.id,
            "name": b.name,
            "score": round(b.current_score, 1),
            "category": b.current_category,
            "trend": round(b.score_trend, 1),
            "industry": b.industry.name if b.industry else None,
        }
        for b in rows
    ]


def recovery_pipeline(db: Session) -> dict:
    """Expected loss vs. potential recovery for stressed accounts."""
    stressed = (
        db.query(Borrower)
        .filter(Borrower.current_category.in_(["High Risk", "Critical", "Moderate"]))
        .all()
    )
    exposure_by_borrower = dict(
        db.query(Loan.borrower_id, func.sum(Loan.outstanding))
        .group_by(Loan.borrower_id)
        .all()
    )
    total_exposure = 0.0
    total_el = 0.0
    for b in stressed:
        exp = exposure_by_borrower.get(b.id, 0.0) or 0.0
        total_exposure += exp
        total_el += expected_loss(exp, b.probability_default)
    recoverable = max(0.0, total_exposure - total_el)
    return {
        "stressed_accounts": len(stressed),
        "exposure_at_risk": round(total_exposure, 2),
        "expected_loss": round(total_el, 2),
        "recoverable": round(recoverable, 2),
    }
