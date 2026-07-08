"""Synthetic banking data generator for InsightIQ.

Creates a realistic, demo-ready dataset:
  * Reference data (regions, branches, industries, roles)
  * Platform users (one per role) with known demo credentials
  * ~1000 borrowers spread across realistic risk archetypes
  * Loans, ~100k transactions, risk-score history, alerts, recommendations

Run:  python -m app.seed.generate_data            (default sizes)
      python -m app.seed.generate_data --small    (fast demo subset)
"""
from __future__ import annotations

import argparse
import random
from datetime import date, datetime, timedelta, timezone

from faker import Faker

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import (
    Alert,
    Borrower,
    Branch,
    Industry,
    Loan,
    Note,
    Recommendation,
    Region,
    RiskScore,
    Role,
    Transaction,
    User,
)
from app.services.early_warning import generate_alerts
from app.services.recommendations import generate_recommendations
from app.services.scoring import feature_keys, score_features

fake = Faker("en_IN")
Faker.seed(42)
random.seed(42)

REGIONS = [
    ("North", "N", 0.35),
    ("South", "S", 0.25),
    ("East", "E", 0.45),
    ("West", "W", 0.3),
    ("Central", "C", 0.4),
]

CITIES = {
    "North": ["Delhi", "Chandigarh", "Jaipur", "Lucknow"],
    "South": ["Bengaluru", "Chennai", "Hyderabad", "Kochi"],
    "East": ["Kolkata", "Patna", "Bhubaneswar", "Guwahati"],
    "West": ["Mumbai", "Pune", "Ahmedabad", "Surat"],
    "Central": ["Bhopal", "Nagpur", "Indore", "Raipur"],
}

INDUSTRIES = [
    ("Information Technology", 0.2),
    ("Manufacturing", 0.4),
    ("Construction", 0.6),
    ("Retail Trade", 0.35),
    ("Healthcare", 0.25),
    ("Agriculture", 0.5),
    ("Hospitality", 0.55),
    ("Logistics", 0.45),
]

LOAN_TYPES = ["Home Loan", "Personal Loan", "Auto Loan", "Business Loan", "Education Loan"]

ROLES = [
    ("admin", "System Administrator"),
    ("executive", "Executive Leadership"),
    ("branch_manager", "Branch Manager"),
    ("relationship_manager", "Relationship Manager"),
    ("risk_officer", "Risk Officer"),
]

DEMO_USERS = [
    ("admin@insightiq.bank", "System Admin", "admin"),
    ("executive@insightiq.bank", "Priya Executive", "executive"),
    ("manager@insightiq.bank", "Rahul Branch Manager", "branch_manager"),
    ("rm@insightiq.bank", "Anita Relationship Manager", "relationship_manager"),
    ("risk@insightiq.bank", "Vikram Risk Officer", "risk_officer"),
]
DEMO_PASSWORD = "Insight@123"

# Archetype -> (probability weight, feature stress range low/high, monthly income trend)
ARCHETYPES = {
    "healthy": (0.32, 0.02, 0.16, 0.005),
    "low": (0.24, 0.14, 0.34, 0.01),
    "moderate": (0.22, 0.38, 0.58, 0.02),
    "high": (0.14, 0.66, 0.86, 0.05),
    "critical": (0.08, 0.85, 1.0, 0.08),
}


def _rand_features(archetype: str, lo: float, hi: float,
                   industry_risk: float, region_risk: float) -> dict:
    feats = {}
    for k in feature_keys():
        base = random.uniform(lo, hi)
        # Add mild per-feature variance so drivers differ between borrowers.
        base *= random.uniform(0.75, 1.2)
        feats[k] = max(0.0, min(1.0, base))
    feats["industry_risk"] = round(industry_risk, 3)
    feats["regional_risk"] = round(region_risk, 3)
    # Fraud is rare for healthy accounts but likelier as stress rises.
    fraud_choices = {
        "healthy": [0, 0, 0, 0, 0],
        "low": [0, 0, 0, 0, 0.3],
        "moderate": [0, 0, 0, 0.3, 0.6],
        "high": [0, 0, 0.4, 0.7, 1.0],
        "critical": [0, 0.5, 0.8, 1.0, 1.0],
    }
    feats["fraud_signals"] = round(feats["fraud_signals"] * random.choice(
        fraud_choices.get(archetype, [0])), 3)
    return feats


def _pick_archetype() -> str:
    r = random.random()
    cum = 0.0
    for name, (w, *_rest) in ARCHETYPES.items():
        cum += w
        if r <= cum:
            return name
    return "healthy"


def _make_transactions(borrower_id: int, monthly_income: float, archetype: str,
                       employment: str, has_gst: bool, months: int, per_month: int):
    rows = []
    today = date.today()
    balance = monthly_income * random.uniform(0.4, 1.5)
    decline = ARCHETYPES[archetype][3]

    for m in range(months, 0, -1):
        month_date = today - timedelta(days=30 * m)
        # Income trends down for stressed archetypes.
        factor = max(0.3, 1.0 - decline * (months - m))
        income = monthly_income * factor * random.uniform(0.92, 1.06)

        # Salary / business credit.
        cat = "salary" if employment == "salaried" else "business"
        salary_day = month_date.replace(day=min(28, random.randint(1, 28)))
        balance += income
        rows.append(dict(borrower_id=borrower_id, txn_date=salary_day, direction="credit",
                         category=cat, channel="neft", amount=round(income, 2),
                         balance_after=round(balance, 2)))

        if has_gst:
            gst_amt = income * random.uniform(0.05, 0.12) * factor
            balance += 0
            rows.append(dict(borrower_id=borrower_id, txn_date=salary_day, direction="credit",
                             category="gst", channel="neft", amount=round(gst_amt, 2),
                             balance_after=round(balance, 2)))

        # Expenses / withdrawals across the month.
        n_exp = max(1, per_month - (2 if has_gst else 1))
        for _ in range(n_exp):
            day = month_date.replace(day=min(28, random.randint(1, 28)))
            channel = random.choices(["upi", "card", "cash", "cheque"],
                                     weights=[5, 3, 2, 1])[0]
            spend_ratio = random.uniform(0.03, 0.14)
            if archetype in ("high", "critical") and channel == "cash":
                spend_ratio *= 1.6
            amount = income * spend_ratio
            balance = max(50.0, balance - amount)
            rows.append(dict(borrower_id=borrower_id, txn_date=day, direction="debit",
                             category=random.choice(["utilities", "shopping", "emi",
                                                     "transfer", "misc"]),
                             channel=channel, amount=round(amount, 2),
                             balance_after=round(balance, 2)))
    return rows


def _risk_history(borrower_id: int, current_score: float, trend: float, features: dict):
    """Backfill 8 months of scores trending toward the current score."""
    rows = []
    now = datetime.now(timezone.utc)
    start = current_score - trend * 8
    for i in range(8):
        s = max(0.0, min(100.0, start + trend * i + random.uniform(-2, 2)))
        res = score_features(features)  # for category mapping consistency
        from app.services.scoring import categorize, probability_of_default

        rows.append(dict(borrower_id=borrower_id, score=round(s, 1),
                        category=categorize(s),
                        probability_default=probability_of_default(s),
                        drivers=res.top_drivers(5), features=features,
                        model_version="1.0.0",
                        scored_at=now - timedelta(days=30 * (8 - i))))
    return rows


def run(n_borrowers: int, months: int, per_month: int, reset: bool = True):
    if reset:
        print("Creating schema...")
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        print("Seeding reference data...")
        regions = []
        for name, code, risk in REGIONS:
            r = Region(name=name, code=code, risk_index=risk)
            db.add(r)
            regions.append(r)

        industries = []
        for name, risk in INDUSTRIES:
            i = Industry(name=name, risk_weight=risk)
            db.add(i)
            industries.append(i)

        for name, desc in ROLES:
            db.add(Role(name=name, description=desc))
        db.flush()

        branches = []
        for idx in range(10):
            region = regions[idx % len(regions)]
            city = random.choice(CITIES[region.name])
            b = Branch(name=f"{city} Main Branch", code=f"BR{idx + 1:03d}",
                       city=city, region_id=region.id)
            db.add(b)
            branches.append(b)
        db.flush()

        print("Creating demo users...")
        # All demo accounts share one password — hash once (bcrypt is expensive).
        demo_hash = hash_password(DEMO_PASSWORD)
        rm_users = []
        for email, full_name, role in DEMO_USERS:
            u = User(email=email, full_name=full_name,
                     hashed_password=demo_hash, role=role,
                     branch_id=branches[0].id if role != "admin" else None)
            db.add(u)
            if role == "relationship_manager":
                rm_users.append(u)
        # A few extra RMs to distribute borrowers.
        for i in range(4):
            u = User(email=f"rm{i + 2}@insightiq.bank",
                     full_name=fake.name(), hashed_password=demo_hash,
                     role="relationship_manager", branch_id=branches[i % len(branches)].id)
            db.add(u)
            rm_users.append(u)
        db.flush()

        print(f"Generating {n_borrowers} borrowers with loans, scores & alerts...")
        txn_batch: list[dict] = []
        risk_batch: list[dict] = []
        cat_count: dict[str, int] = {}

        for n in range(n_borrowers):
            archetype = _pick_archetype()
            _, lo, hi, trend_rate = ARCHETYPES[archetype]
            industry = random.choice(industries)
            branch = random.choice(branches)
            region = next(r for r in regions if r.id == branch.region_id)
            employment = random.choices(["salaried", "self_employed"], weights=[6, 4])[0]
            has_gst = employment == "self_employed" and random.random() < 0.7

            annual_income = random.randint(4, 60) * 100000
            monthly_income = annual_income / 12

            features = _rand_features(archetype, lo, hi, industry.risk_weight, region.risk_index)
            result = score_features(features)
            trend = round(trend_rate * 100 * random.uniform(-0.4, 1.0), 2)
            if archetype in ("high", "critical"):
                trend = abs(trend)

            rm = random.choice(rm_users)
            b = Borrower(
                external_id=f"BRW{100000 + n}",
                name=fake.name(),
                email=fake.email(),
                phone=fake.phone_number()[:20],
                dob=fake.date_of_birth(minimum_age=24, maximum_age=65),
                gender=random.choice(["Male", "Female"]),
                occupation=fake.job()[:80],
                employment_type=employment,
                annual_income=annual_income,
                city=branch.city,
                address=fake.address()[:250],
                customer_since=fake.date_between(start_date="-8y", end_date="-1y"),
                industry_id=industry.id,
                branch_id=branch.id,
                region_id=region.id,
                relationship_manager_id=rm.id,
                current_score=result.score,
                current_category=result.category,
                probability_default=result.probability_default,
                score_trend=trend,
                features=features,
            )
            db.add(b)
            db.flush()  # get id

            cat_count[result.category] = cat_count.get(result.category, 0) + 1

            # Loans (1-3).
            n_loans = random.randint(1, 3)
            for _ in range(n_loans):
                principal = random.randint(2, 50) * 100000
                outstanding = principal * random.uniform(0.2, 0.95)
                rate = round(random.uniform(8.5, 15.5), 2)
                tenure = random.choice([24, 36, 48, 60, 120, 180])
                emi = round(outstanding / tenure * (1 + rate / 100), 2)
                missed = 0
                if archetype == "high":
                    missed = random.randint(0, 2)
                elif archetype == "critical":
                    missed = random.randint(2, 5)
                db.add(Loan(
                    borrower_id=b.id, loan_type=random.choice(LOAN_TYPES),
                    principal=principal, outstanding=round(outstanding, 2),
                    interest_rate=rate, tenure_months=tenure, emi_amount=emi,
                    disbursed_date=fake.date_between(start_date="-5y", end_date="-6m"),
                    status="active", missed_payments=missed,
                ))

            # Transactions.
            txn_batch.extend(_make_transactions(
                b.id, monthly_income, archetype, employment, has_gst, months, per_month))

            # Risk history.
            risk_batch.extend(_risk_history(b.id, result.score, trend, features))

            # Alerts + recommendations.
            for a in generate_alerts(features):
                db.add(Alert(
                    borrower_id=b.id, alert_type=a["alert_type"], priority=a["priority"],
                    severity=a["severity"], title=a["title"], description=a["description"],
                    confidence=a["confidence"], recommended_action=a["recommended_action"],
                    status="open",
                    created_at=datetime.now(timezone.utc) - timedelta(
                        hours=random.randint(0, 72)),
                ))
            for rec in generate_recommendations(result.category, result.top_drivers(6)):
                db.add(Recommendation(
                    borrower_id=b.id, action=rec["action"], priority=rec["priority"],
                    rationale=rec["rationale"], status="pending"))

            if archetype in ("high", "critical") and random.random() < 0.5:
                db.add(Note(
                    borrower_id=b.id, author_name=rm.full_name,
                    content=random.choice([
                        "Customer contacted regarding recent stress signals; awaiting documents.",
                        "Discussed restructuring options over call. Follow-up scheduled.",
                        "Site visit completed. Business activity appears reduced.",
                    ])))

            # Flush transactions periodically to keep memory bounded.
            if len(txn_batch) >= 5000:
                db.bulk_insert_mappings(Transaction, txn_batch)
                txn_batch.clear()
            if len(risk_batch) >= 5000:
                db.bulk_insert_mappings(RiskScore, risk_batch)
                risk_batch.clear()

            if (n + 1) % 200 == 0:
                db.commit()
                print(f"  ...{n + 1}/{n_borrowers} borrowers")

        if txn_batch:
            db.bulk_insert_mappings(Transaction, txn_batch)
        if risk_batch:
            db.bulk_insert_mappings(RiskScore, risk_batch)
        db.commit()

        txn_total = db.query(Transaction).count()
        print("\nSeed complete.")
        print(f"  Borrowers   : {db.query(Borrower).count()}")
        print(f"  Loans       : {db.query(Loan).count()}")
        print(f"  Transactions: {txn_total}")
        print(f"  Alerts      : {db.query(Alert).count()}")
        print(f"  Distribution: {cat_count}")
        print("\nDemo login: any of the accounts below")
        for email, _n, role in DEMO_USERS:
            print(f"  {role:22s} {email}  /  {DEMO_PASSWORD}")
    finally:
        db.close()


def seed_if_empty(n_borrowers: int = 70, months: int = 6, per_month: int = 4) -> bool:
    """Seed a compact demo dataset only if the database is empty.

    Used for serverless / first-boot environments (e.g. Vercel) where the
    database lives in ephemeral storage. Returns True if seeding ran.
    """
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).first() is not None:
            return False
    finally:
        db.close()
    run(n_borrowers=n_borrowers, months=months, per_month=per_month, reset=False)
    return True


def main():
    parser = argparse.ArgumentParser(description="Seed InsightIQ demo data")
    parser.add_argument("--small", action="store_true", help="Fast subset for quick demos")
    parser.add_argument("--borrowers", type=int, default=None)
    parser.add_argument("--months", type=int, default=12)
    args = parser.parse_args()

    if args.small:
        run(n_borrowers=args.borrowers or 150, months=args.months, per_month=8)
    else:
        # 1000 borrowers x (1 salary + ~99 txns) ~= 100k transactions.
        run(n_borrowers=args.borrowers or 1000, months=args.months, per_month=8)


if __name__ == "__main__":
    main()
