from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import User
from app.services import portfolio as pf
from app.services.explainer import portfolio_insights

router = APIRouter(prefix="/ai-insights", tags=["ai"])


@router.get("")
def ai_insights(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    industries = pf.industry_distribution(db)
    regions = pf.regional_performance(db)
    kpis = pf.portfolio_kpis(db)
    trends = pf.monthly_trends(db)

    findings: list[dict] = []

    if industries:
        worst = industries[0]
        findings.append(
            {
                "text": f"{worst['industry']} sector shows the highest average stress "
                f"at {worst['avg_stress']}/100 across {worst['borrowers']} borrowers.",
                "severity": "high",
            }
        )
        best = industries[-1]
        findings.append(
            {
                "text": f"{best['industry']} portfolio remains the most stable "
                f"(avg stress {best['avg_stress']}/100).",
                "severity": "low",
            }
        )

    findings.append(
        {
            "text": f"{kpis['high_risk'] + kpis['critical']} borrowers require immediate "
            f"intervention ({kpis['critical']} critical, {kpis['high_risk']} high-risk).",
            "severity": "high",
        }
    )

    if regions:
        low = min(regions, key=lambda r: r["avg_stress"])
        findings.append(
            {
                "text": f"Average stress is lowest in {low['region']} region "
                f"({low['avg_stress']}/100).",
                "severity": "low",
            }
        )

    if len(trends) >= 2:
        delta = trends[-1]["avg_stress"] - trends[-2]["avg_stress"]
        direction = "increased" if delta > 0 else "decreased"
        findings.append(
            {
                "text": f"Portfolio average stress {direction} by {abs(round(delta, 1))} "
                f"points month-over-month.",
                "severity": "high" if delta > 0 else "low",
            }
        )

    insights = portfolio_insights({"findings": findings})
    return {
        "insights": [
            {"text": t, "severity": f.get("severity", "medium")}
            for t, f in zip(insights, findings + [{}] * len(insights))
        ][: len(findings)],
        "generated_from": "backend-metrics",
    }
