"""Scenario Simulator.

Applies what-if adjustments to a borrower's feature vector and re-runs the
scoring engine. All maths happens in the backend engine; nothing is delegated
to the LLM.
"""
from __future__ import annotations

from app.services.scoring import categorize, score_features

# Supported levers and how they perturb the feature vector.
# Each lever takes an `intensity` in [0,1] (fraction of the change applied).


def _adj(features: dict[str, float], key: str, delta: float) -> None:
    features[key] = max(0.0, min(1.0, features.get(key, 0.0) + delta))


def apply_scenario(base_features: dict[str, float], params: dict) -> dict:
    """Return the simulated score result and recovery probability."""
    f = dict(base_features)

    salary_change = float(params.get("salary_change_pct", 0)) / 100.0  # -0.3 = 30% cut
    business_change = float(params.get("business_change_pct", 0)) / 100.0
    rate_change = float(params.get("interest_rate_change_pct", 0)) / 100.0
    emi_restructure = float(params.get("emi_reduction_pct", 0)) / 100.0
    tenure_extension = float(params.get("tenure_extension_pct", 0)) / 100.0

    # Salary reduction increases salary_reduction & emi_burden stress.
    if salary_change < 0:
        _adj(f, "salary_reduction", -salary_change * 1.2)
        _adj(f, "emi_burden", -salary_change * 0.6)
        _adj(f, "savings_reduction", -salary_change * 0.4)
    elif salary_change > 0:
        _adj(f, "salary_reduction", -salary_change * 0.8)
        _adj(f, "emi_burden", -salary_change * 0.4)

    # Business growth/decline.
    if business_change < 0:
        _adj(f, "business_revenue_reduction", -business_change * 1.1)
        _adj(f, "gst_reduction", -business_change * 0.8)
        _adj(f, "cash_flow_volatility", -business_change * 0.5)
    elif business_change > 0:
        _adj(f, "business_revenue_reduction", -business_change * 1.0)
        _adj(f, "gst_reduction", -business_change * 0.6)

    # Interest rate movements affect EMI burden.
    _adj(f, "emi_burden", rate_change * 1.5)

    # EMI restructuring / tenure extension relieve EMI burden & debt ratio.
    _adj(f, "emi_burden", -(emi_restructure + tenure_extension * 0.6))
    _adj(f, "debt_ratio", -(emi_restructure * 0.5))

    result = score_features(f)

    base = score_features(base_features)
    delta = round(result.score - base.score, 1)

    # Recovery probability: how far the account moves back toward healthy.
    recovery = max(0.0, min(1.0, (base.score - result.score) / max(base.score, 1) + 0.5))
    if result.score <= base.score:
        recovery = round(min(0.98, 0.5 + (base.score - result.score) / 100.0 + 0.2), 2)
    else:
        recovery = round(max(0.02, 0.5 - (result.score - base.score) / 100.0), 2)

    return {
        "base_score": base.score,
        "new_score": result.score,
        "delta": delta,
        "category": result.category,
        "base_category": base.category,
        "probability_default": result.probability_default,
        "recovery_probability": recovery,
        "drivers": result.top_drivers(6),
        "improved": result.score < base.score,
    }


def project_trend(current_score: float, monthly_delta: float, months: int = 6) -> list[dict]:
    """Simple forward projection of the score for the future-trend chart."""
    out = []
    s = current_score
    for m in range(1, months + 1):
        s = max(0.0, min(100.0, s + monthly_delta))
        out.append({"month": m, "score": round(s, 1), "category": categorize(s)})
    return out
