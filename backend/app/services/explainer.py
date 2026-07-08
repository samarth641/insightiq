"""Explainable AI layer.

Turns backend-computed scores and features into natural language. When an
OpenAI API key is configured, ChatGPT is used purely for *wording*. When it is
not, a deterministic template engine produces equivalent narratives so the
platform is fully functional offline.

CRITICAL: This module NEVER computes a score. It only receives numbers that the
scoring engine already produced and describes them.
"""
from __future__ import annotations

import json
from typing import Optional

from app.core.config import settings

_SYSTEM = (
    "You are InsightIQ, an enterprise banking credit-risk analyst assistant. "
    "You NEVER compute or invent risk scores — every number you are given was "
    "produced by the bank's internal ML engine. Explain results clearly, "
    "concisely and professionally for banking staff. Do not use markdown headers."
)


def _client():
    if not settings.ai_enabled:
        return None
    try:
        from openai import OpenAI

        return OpenAI(api_key=settings.openai_api_key)
    except Exception:  # pragma: no cover - defensive
        return None


def _chat(prompt: str, max_tokens: int = 320) -> Optional[str]:
    client = _client()
    if client is None:
        return None
    try:
        resp = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": _SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.4,
            max_tokens=max_tokens,
        )
        return resp.choices[0].message.content.strip()
    except Exception:
        return None


# --------------------------------------------------------------------------- #
# Borrower-level explanations
# --------------------------------------------------------------------------- #
def borrower_risk_explanation(context: dict) -> dict:
    drivers = context.get("drivers", [])[:4]
    driver_txt = ", ".join(
        f"{d['label']} ({round(d['impact_pct'])}%)" for d in drivers
    ) or "no significant stress drivers"

    prompt = (
        "Explain the following borrower's credit stress result in 3-4 sentences. "
        "The score and drivers are already computed — describe them, do not change them.\n"
        f"Name: {context.get('name')}\n"
        f"Credit Stress Score: {context.get('score')}/100 ({context.get('category')})\n"
        f"Probability of default: {round(context.get('probability_default', 0) * 100)}%\n"
        f"Top drivers: {driver_txt}\n"
        f"Outstanding: {context.get('outstanding')}"
    )
    ai = _chat(prompt)
    if ai:
        source = "openai"
        summary = ai
    else:
        source = "fallback"
        summary = _fallback_risk_explanation(context, driver_txt)

    return {
        "explanation": summary,
        "source": source,
    }


def _fallback_risk_explanation(context: dict, driver_txt: str) -> str:
    cat = context.get("category")
    name = context.get("name", "This borrower")
    score = context.get("score")
    pd = round(context.get("probability_default", 0) * 100)
    tone = {
        "Healthy": "shows a healthy repayment profile with no material stress signals",
        "Low Risk": "remains largely stable with only minor stress indicators",
        "Moderate": "is showing early signs of financial stress that warrant monitoring",
        "High Risk": "is exhibiting significant financial stress and needs proactive engagement",
        "Critical": "is under severe financial stress with a high likelihood of default",
    }.get(cat, "shows mixed signals")
    return (
        f"{name} currently carries a Credit Stress Score of {score}/100, placing them in the "
        f"'{cat}' band. The account {tone}. The score is primarily driven by {driver_txt}. "
        f"The model estimates a {pd}% probability of default over the forecast horizon; "
        f"recommended actions have been generated to help mitigate this risk early."
    )


def borrower_summary(context: dict) -> str:
    prompt = (
        "Write a 2-3 sentence executive summary of this borrower for a relationship "
        "manager. Use only the provided facts.\n" + json.dumps(context, default=str)
    )
    ai = _chat(prompt, max_tokens=220)
    if ai:
        return ai
    return (
        f"{context.get('name')} ({context.get('occupation', 'customer')}) holds "
        f"{context.get('loan_count', 0)} loan(s) with an outstanding of "
        f"{context.get('outstanding')}. Current risk band: {context.get('category')} "
        f"(score {context.get('score')}/100)."
    )


def rm_briefing(context: dict) -> str:
    drivers = context.get("drivers", [])[:3]
    actions = context.get("recommendations", [])[:3]
    driver_txt = "; ".join(d["label"] for d in drivers) or "none"
    action_txt = "; ".join(a["action"] for a in actions) or "routine monitoring"
    prompt = (
        "Write a short relationship-manager call briefing (3-4 sentences) using only "
        "these facts.\n"
        f"Borrower: {context.get('name')}, band {context.get('category')} "
        f"(score {context.get('score')}). Key drivers: {driver_txt}. "
        f"Suggested actions: {action_txt}."
    )
    ai = _chat(prompt)
    if ai:
        return ai
    return (
        f"Briefing for {context.get('name')}: the account is in the "
        f"'{context.get('category')}' band (score {context.get('score')}/100). "
        f"Focus the conversation on {driver_txt}. Recommended next steps: {action_txt}. "
        f"Document outcomes in relationship notes after the call."
    )


# --------------------------------------------------------------------------- #
# Portfolio / executive explanations
# --------------------------------------------------------------------------- #
def executive_summary(context: dict) -> dict:
    prompt = (
        "Write a 4-5 sentence executive portfolio summary for bank leadership using "
        "ONLY these already-computed figures. Do not invent numbers.\n"
        + json.dumps(context, default=str)
    )
    ai = _chat(prompt, max_tokens=380)
    if ai:
        return {"summary": ai, "source": "openai"}
    return {"summary": _fallback_exec_summary(context), "source": "fallback"}


def _fallback_exec_summary(c: dict) -> str:
    return (
        f"The portfolio spans {c.get('total_borrowers')} borrowers with total exposure of "
        f"{_money(c.get('portfolio_value', 0))} across {c.get('total_loans')} loans. "
        f"The average credit stress score stands at {c.get('avg_stress')}/100, with "
        f"{c.get('high_risk')} high-risk and {c.get('critical')} critical accounts requiring "
        f"attention. Expected NPA exposure is estimated at {_money(c.get('expected_npa', 0))}. "
        f"{c.get('todays_alerts', 0)} new early-warning alerts were generated today; "
        f"proactive intervention on flagged accounts is advised to protect asset quality."
    )


def portfolio_insights(context: dict) -> list[str]:
    """Generate natural-language portfolio insights (bullet strings)."""
    ai = _chat(
        "Rewrite each of these portfolio findings as a crisp one-line insight for a bank "
        "dashboard. Return one insight per line, no bullets or numbering. Use only these "
        "facts:\n" + json.dumps(context.get("findings", []), default=str),
        max_tokens=300,
    )
    if ai:
        return [ln.strip("-• ").strip() for ln in ai.splitlines() if ln.strip()]
    return [f["text"] for f in context.get("findings", [])]


def _money(v: float) -> str:
    try:
        v = float(v)
    except (TypeError, ValueError):
        return str(v)
    if abs(v) >= 1e7:
        return f"₹{v / 1e7:.2f} Cr"
    if abs(v) >= 1e5:
        return f"₹{v / 1e5:.2f} L"
    return f"₹{v:,.0f}"
