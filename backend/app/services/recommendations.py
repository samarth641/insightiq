"""Recommendation Engine.

Maps risk category and the dominant stress drivers to a prioritised set of
proactive relationship-manager actions.
"""
from __future__ import annotations

# Driver -> candidate actions (ordered by relevance).
_DRIVER_ACTIONS: dict[str, list[str]] = {
    "salary_reduction": ["Call Customer", "Collect Updated Financial Documents"],
    "income_instability": ["Call Customer", "Increase Monitoring"],
    "avg_balance_decline": ["Increase Monitoring", "Schedule Branch Visit"],
    "increasing_withdrawals": ["Increase Monitoring", "Call Customer"],
    "credit_utilization": ["Review Credit Limit", "Offer Financial Counselling"],
    "debt_ratio": ["Offer Restructuring", "Review Credit Limit"],
    "savings_reduction": ["Offer Financial Counselling", "Increase Monitoring"],
    "emi_burden": ["Offer Restructuring", "Schedule Branch Visit"],
    "missed_payments": ["Escalate Case", "Call Customer"],
    "cheque_bounce": ["Escalate Case", "Collect Updated Financial Documents"],
    "business_revenue_reduction": ["Recommend Working Capital", "Schedule Branch Visit"],
    "gst_reduction": ["Collect Updated Financial Documents", "Recommend Working Capital"],
    "upi_pattern_change": ["Increase Monitoring"],
    "loan_enquiries": ["Increase Monitoring", "Review Credit Limit"],
    "cash_flow_volatility": ["Recommend Working Capital", "Increase Monitoring"],
    "industry_risk": ["Increase Monitoring"],
    "regional_risk": ["Increase Monitoring"],
    "fraud_signals": ["Escalate Case"],
}

_PRIORITY_BY_CATEGORY = {
    "Healthy": "Low",
    "Low Risk": "Low",
    "Moderate": "Medium",
    "High Risk": "High",
    "Critical": "Critical",
}


def generate_recommendations(category: str, drivers: list[dict]) -> list[dict]:
    """Build a de-duplicated, prioritised recommendation list."""
    priority = _PRIORITY_BY_CATEGORY.get(category, "Medium")
    seen: set[str] = set()
    recs: list[dict] = []

    for d in drivers[:5]:
        for action in _DRIVER_ACTIONS.get(d["key"], []):
            if action in seen:
                continue
            seen.add(action)
            recs.append(
                {
                    "action": action,
                    "priority": priority,
                    "rationale": f"Driven by {d['label']} "
                    f"({round(d['impact_pct'])}% of stress).",
                }
            )
        if len(recs) >= 5:
            break

    if category in ("Healthy", "Low Risk") and not recs:
        recs.append(
            {
                "action": "Increase Monitoring",
                "priority": "Low",
                "rationale": "Account healthy — maintain routine monitoring cadence.",
            }
        )
    return recs[:5]
