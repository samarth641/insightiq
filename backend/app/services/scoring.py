"""Credit Stress Scoring Engine.

Deterministic, explainable, and configurable. The engine consumes a feature
vector where every feature is normalised to [0, 1] and represents the amount of
*stress* it contributes (0 = healthy, 1 = maximum stress). Each feature is
multiplied by a configurable weight; the weighted sum is scaled to a 0-100
Credit Stress Score.

This is the ONLY place a score is ever produced. The ChatGPT layer never
computes scores — it only narrates the output of this engine.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Iterable

# Human readable labels for every supported feature.
FEATURE_LABELS: dict[str, str] = {
    "salary_reduction": "Salary Reduction",
    "income_instability": "Income Instability",
    "avg_balance_decline": "Average Balance Decline",
    "increasing_withdrawals": "Increasing Withdrawals",
    "credit_utilization": "Credit Utilization",
    "debt_ratio": "Debt-to-Income Ratio",
    "savings_reduction": "Savings Reduction",
    "emi_burden": "EMI Burden",
    "missed_payments": "Missed Payments",
    "cheque_bounce": "Cheque Bounce",
    "business_revenue_reduction": "Business Revenue Reduction",
    "gst_reduction": "GST Filing Reduction",
    "upi_pattern_change": "UPI Pattern Change",
    "loan_enquiries": "Recent Loan Enquiries",
    "cash_flow_volatility": "Cash Flow Volatility",
    "industry_risk": "Industry Risk",
    "regional_risk": "Regional Risk",
    "fraud_signals": "Fraud Signals",
}

# Default weights. Higher weight => stronger influence on the stress score.
# The engine is configurable: pass a custom weight map to `score_features`.
DEFAULT_WEIGHTS: dict[str, float] = {
    "salary_reduction": 1.4,
    "income_instability": 1.2,
    "avg_balance_decline": 1.1,
    "increasing_withdrawals": 0.9,
    "credit_utilization": 1.3,
    "debt_ratio": 1.4,
    "savings_reduction": 0.9,
    "emi_burden": 1.3,
    "missed_payments": 1.8,
    "cheque_bounce": 1.5,
    "business_revenue_reduction": 1.2,
    "gst_reduction": 0.9,
    "upi_pattern_change": 0.6,
    "loan_enquiries": 0.8,
    "cash_flow_volatility": 1.0,
    "industry_risk": 0.7,
    "regional_risk": 0.5,
    "fraud_signals": 2.0,
}

MODEL_VERSION = "1.0.0"


@dataclass
class Driver:
    key: str
    label: str
    value: float          # normalised feature value [0,1]
    weight: float
    contribution: float   # share of total stress (0-100 points)
    impact_pct: float     # % of total score attributable to this driver

    def as_dict(self) -> dict:
        return {
            "key": self.key,
            "label": self.label,
            "value": round(self.value, 4),
            "weight": self.weight,
            "contribution": round(self.contribution, 2),
            "impact_pct": round(self.impact_pct, 1),
        }


@dataclass
class ScoreResult:
    score: float
    category: str
    probability_default: float
    drivers: list[Driver] = field(default_factory=list)
    features: dict[str, float] = field(default_factory=dict)
    model_version: str = MODEL_VERSION

    def top_drivers(self, n: int = 5) -> list[dict]:
        return [d.as_dict() for d in self.drivers[:n]]

    def as_dict(self) -> dict:
        return {
            "score": round(self.score, 1),
            "category": self.category,
            "probability_default": round(self.probability_default, 4),
            "drivers": [d.as_dict() for d in self.drivers],
            "features": {k: round(v, 4) for k, v in self.features.items()},
            "model_version": self.model_version,
        }


def categorize(score: float) -> str:
    if score < 20:
        return "Healthy"
    if score < 40:
        return "Low Risk"
    if score < 60:
        return "Moderate"
    if score < 80:
        return "High Risk"
    return "Critical"


CATEGORY_ORDER = ["Healthy", "Low Risk", "Moderate", "High Risk", "Critical"]


def _clamp01(x: float) -> float:
    return max(0.0, min(1.0, float(x)))


def probability_of_default(score: float) -> float:
    """Map a 0-100 stress score to a calibrated PD via a logistic curve."""
    import math

    # Centered around 65 so High Risk/Critical accounts carry meaningful PD.
    return round(1.0 / (1.0 + math.exp(-0.09 * (score - 62))), 4)


def score_features(
    features: dict[str, float],
    weights: dict[str, float] | None = None,
) -> ScoreResult:
    """Compute the credit stress score from a normalised feature vector."""
    w = {**DEFAULT_WEIGHTS, **(weights or {})}

    total_weight = sum(w[k] for k in FEATURE_LABELS)
    weighted_sum = 0.0
    contributions: list[Driver] = []

    for key in FEATURE_LABELS:
        value = _clamp01(features.get(key, 0.0))
        weight = w.get(key, 0.0)
        # Each feature can contribute up to (weight/total_weight)*100 points.
        contribution = (value * weight / total_weight) * 100.0
        weighted_sum += contribution
        contributions.append(
            Driver(
                key=key,
                label=FEATURE_LABELS[key],
                value=value,
                weight=weight,
                contribution=contribution,
                impact_pct=0.0,
            )
        )

    score = round(min(100.0, weighted_sum), 1)

    total_contrib = sum(c.contribution for c in contributions) or 1.0
    for c in contributions:
        c.impact_pct = (c.contribution / total_contrib) * 100.0

    contributions.sort(key=lambda d: d.contribution, reverse=True)

    return ScoreResult(
        score=score,
        category=categorize(score),
        probability_default=probability_of_default(score),
        drivers=contributions,
        features={k: _clamp01(features.get(k, 0.0)) for k in FEATURE_LABELS},
    )


def expected_loss(outstanding: float, pd: float, lgd: float = 0.45) -> float:
    """Expected Loss = Exposure at Default x PD x Loss Given Default."""
    return round(outstanding * pd * lgd, 2)


def feature_keys() -> Iterable[str]:
    return FEATURE_LABELS.keys()
