"""Borrower profile & analytics assembly from stored transactional data."""
from __future__ import annotations

from collections import defaultdict
from datetime import date

from sqlalchemy.orm import Session

from app.models import Borrower, RiskScore, Transaction


def _month_key(d: date) -> str:
    return f"{d.year}-{d.month:02d}"


def monthly_series(db: Session, borrower_id: int) -> dict:
    """Aggregate transactions into monthly financial time series."""
    txns = (
        db.query(Transaction)
        .filter(Transaction.borrower_id == borrower_id)
        .order_by(Transaction.txn_date.asc())
        .all()
    )

    income = defaultdict(float)
    business = defaultdict(float)
    expense = defaultdict(float)
    withdrawals = defaultdict(float)
    upi = defaultdict(float)
    gst = defaultdict(float)
    bal_sum = defaultdict(float)
    bal_cnt = defaultdict(int)

    for t in txns:
        mk = _month_key(t.txn_date)
        bal_sum[mk] += t.balance_after
        bal_cnt[mk] += 1
        if t.direction == "credit":
            if t.category == "salary":
                income[mk] += t.amount
            elif t.category in ("business", "revenue"):
                business[mk] += t.amount
            if t.category == "gst":
                gst[mk] += t.amount
        else:
            expense[mk] += t.amount
            if t.channel == "cash":
                withdrawals[mk] += t.amount
        if t.channel == "upi":
            upi[mk] += t.amount

    months = sorted(set(list(bal_sum.keys())))

    def series(src, months):
        return [round(src.get(m, 0.0), 2) for m in months]

    balance = [round(bal_sum[m] / max(1, bal_cnt[m]), 2) for m in months]
    income_s = series(income, months)
    business_s = series(business, months)
    expense_s = series(expense, months)
    cashflow = [round(i + b - e, 2) for i, b, e in zip(income_s, business_s, expense_s)]
    savings = []
    run = 0.0
    for c in cashflow:
        run = max(0.0, run + c * 0.15)
        savings.append(round(run, 2))

    return {
        "months": months,
        "income": income_s,
        "business_revenue": business_s,
        "expense": expense_s,
        "cash_flow": cashflow,
        "avg_balance": balance,
        "withdrawals": series(withdrawals, months),
        "upi_activity": series(upi, months),
        "gst": series(gst, months),
        "savings": savings,
    }


def risk_timeline(db: Session, borrower_id: int) -> list[dict]:
    rows = (
        db.query(RiskScore)
        .filter(RiskScore.borrower_id == borrower_id)
        .order_by(RiskScore.scored_at.asc())
        .all()
    )
    return [
        {
            "date": r.scored_at.strftime("%Y-%m-%d"),
            "score": round(r.score, 1),
            "category": r.category,
            "probability_default": round(r.probability_default, 4),
        }
        for r in rows
    ]


def emi_timeline(borrower: Borrower) -> list[dict]:
    out = []
    for loan in borrower.loans:
        out.append(
            {
                "loan_type": loan.loan_type,
                "emi_amount": loan.emi_amount,
                "outstanding": loan.outstanding,
                "tenure_months": loan.tenure_months,
                "missed_payments": loan.missed_payments,
                "status": loan.status,
                "interest_rate": loan.interest_rate,
                "disbursed_date": loan.disbursed_date.strftime("%Y-%m-%d")
                if loan.disbursed_date
                else None,
            }
        )
    return out
