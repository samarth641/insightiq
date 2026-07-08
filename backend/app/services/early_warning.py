"""Early Warning System.

Translates the borrower feature vector into concrete, prioritised alerts that
fire *before* a default occurs. Each rule maps a stress feature crossing a
threshold to an actionable alert.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class AlertRule:
    feature: str
    alert_type: str
    threshold: float
    title: str
    description_tpl: str
    recommended_action: str
    base_severity: int  # 1-5 at threshold, scales up with value


RULES: list[AlertRule] = [
    AlertRule("salary_reduction", "Rapid Income Decline", 0.45,
              "Rapid income decline detected",
              "Monthly salary credits have dropped by ~{pct}% versus the trailing baseline.",
              "Call customer to verify employment status", 4),
    AlertRule("avg_balance_decline", "Balance Reduction", 0.5,
              "Sustained balance reduction",
              "Average account balance has declined ~{pct}% over recent months.",
              "Increase monitoring frequency", 3),
    AlertRule("income_instability", "Salary Delay", 0.5,
              "Irregular / delayed salary credits",
              "Salary credit timing has become irregular (instability index {pct}%).",
              "Confirm income continuity with customer", 3),
    AlertRule("increasing_withdrawals", "High Cash Withdrawals", 0.55,
              "Elevated cash withdrawals",
              "Cash withdrawal ratio is elevated (~{pct}% of outflows).",
              "Review cash-flow purpose with customer", 3),
    AlertRule("business_revenue_reduction", "Business Slowdown", 0.5,
              "Business revenue slowdown",
              "Business inflows have contracted ~{pct}% — possible slowdown.",
              "Offer working capital assessment", 4),
    AlertRule("emi_burden", "Increasing EMI Burden", 0.6,
              "High EMI burden",
              "EMI obligations consume ~{pct}% of monthly inflows.",
              "Evaluate restructuring / tenure extension", 4),
    AlertRule("credit_utilization", "Credit Utilization Increase", 0.6,
              "Rising credit utilization",
              "Credit utilization has risen to ~{pct}%.",
              "Review credit limit and exposure", 3),
    AlertRule("savings_reduction", "Savings Depletion", 0.55,
              "Savings depletion",
              "Savings buffer has depleted ~{pct}% — reduced shock absorption.",
              "Offer financial counselling", 2),
    AlertRule("gst_reduction", "GST Decline", 0.5,
              "GST filing decline",
              "GST turnover has fallen ~{pct}% — business stress signal.",
              "Collect updated financial documents", 3),
    AlertRule("cheque_bounce", "Repeated Overdraft", 0.4,
              "Cheque bounce / overdraft events",
              "Repeated cheque bounce / overdraft events detected ({pct}% intensity).",
              "Escalate case for review", 5),
    AlertRule("missed_payments", "Missed Payments", 0.35,
              "Missed EMI payments",
              "Missed payment intensity at {pct}% — repayment discipline weakening.",
              "Immediate collections follow-up", 5),
    AlertRule("fraud_signals", "Fraud Signal", 0.4,
              "Potential fraud signal",
              "Anomalous transaction pattern flagged (confidence {pct}%).",
              "Escalate to risk & compliance", 5),
]

_PRIORITY = {1: "Low", 2: "Low", 3: "Medium", 4: "High", 5: "Critical"}


def _priority_for(sev: int) -> str:
    return _PRIORITY.get(max(1, min(5, sev)), "Medium")


def generate_alerts(features: dict[str, float]) -> list[dict]:
    """Return a list of alert dicts for features breaching their thresholds."""
    alerts: list[dict] = []
    for rule in RULES:
        value = float(features.get(rule.feature, 0.0))
        if value < rule.threshold:
            continue
        # Severity scales from base up to 5 as the value approaches 1.0.
        span = max(0.001, 1.0 - rule.threshold)
        scaled = rule.base_severity + (value - rule.threshold) / span
        severity = int(max(1, min(5, round(scaled))))
        pct = round(value * 100)
        confidence = round(min(0.99, 0.55 + value * 0.4), 2)
        alerts.append(
            {
                "alert_type": rule.alert_type,
                "title": rule.title,
                "description": rule.description_tpl.format(pct=pct),
                "severity": severity,
                "priority": _priority_for(severity),
                "confidence": confidence,
                "recommended_action": rule.recommended_action,
                "feature": rule.feature,
            }
        )
    alerts.sort(key=lambda a: (a["severity"], a["confidence"]), reverse=True)
    return alerts
