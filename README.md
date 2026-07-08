# InsightIQ

### Predict Risk. Enable Action. Protect Growth.

> AI-powered **Enterprise Credit Intelligence Platform** for banks — detect borrower financial stress *before* loans turn into NPAs.

## Live demo

| | URL |
| --- | --- |
| **App** | https://frontend-rho-lac-o0pppafhw1.vercel.app |
| **API** | https://backend-jade-nu-73.vercel.app ( docs → `/docs` ) |

**Demo login** — password `Insight@123` for all roles (e.g. `executive@insightiq.bank`, `risk@insightiq.bank`, `rm@insightiq.bank`).

> ⏱️ The serverless API auto-seeds a compact demo dataset on cold start, so the very first request after idle may take a few seconds.

---

## The problem

Banks typically detect credit stress only *after* EMIs are overdue — by then, recovery is expensive and asset quality is already damaged. Traditional monitoring is reactive, manual, and opaque.

## Our solution

InsightIQ continuously analyzes borrower behaviour, cash flow, and repayment signals to compute a dynamic, **explainable Credit Stress Score (0–100)** across 18 weighted signals. It then explains *why* each borrower is at risk, recommends proactive actions, prioritises accounts for relationship managers, and gives executives portfolio-wide intelligence — all without heavy infrastructure.

## Why it wins

- **Explainable by design** — every score is traceable to weighted drivers; the LLM only narrates numbers the ML engine computed (it never invents a score).
- **Proactive, not reactive** — early-warning alerts fire before default.
- **Actionable** — recommendation engine + scenario simulator turn risk into next steps.
- **Enterprise-grade UX** — Bloomberg/Linear-inspired dark-first UI.
- **Lightweight** — no Docker/Redis/Kafka; runs on SQLite locally and serverless on Vercel.

---

**InsightIQ** is an AI-powered **Enterprise Credit Intelligence Platform** that helps banks detect early signs of borrower financial stress *before* loans become Non-Performing Assets (NPAs).

It continuously analyzes borrower behaviour, financial activity and repayment trends to compute a dynamic, explainable **Credit Stress Score**, then explains *why* a borrower is at risk, recommends proactive actions, prioritises customers for relationship managers, and gives executives complete portfolio intelligence.

> This is an internal banking platform, not a customer-facing application.

---

## Architecture

```
insightiq/
├── backend/          FastAPI + SQLAlchemy + JWT + ML scoring engine
│   └── app/
│       ├── core/         config, database, security
│       ├── models/       SQLAlchemy ORM (15 tables)
│       ├── schemas/      Pydantic models
│       ├── services/     scoring · early-warning · recommendations · scenario · explainer · portfolio
│       ├── api/routes/   auth · dashboard · borrowers · portfolio · alerts · analytics · ai · scenario · reports · settings · search
│       └── seed/         synthetic banking data generator
└── frontend/         Next.js 14 (App Router) + TypeScript + Tailwind + Recharts + Framer Motion
    └── src/
        ├── app/          routes (login, dashboard, borrowers, portfolio, alerts, analytics, ai-insights, scenario, reports, settings, profile)
        ├── components/   design system (ui/, charts/, layout/)
        └── lib/          api client, auth, hooks, formatting, risk metadata
```

### Key design principles

- **The ML engine computes every score. ChatGPT never does.** The Explainable-AI layer only turns backend-computed numbers into natural language. When `OPENAI_API_KEY` is set it uses ChatGPT; otherwise it falls back to a deterministic template engine so the demo runs fully offline.
- **Configurable scoring engine** — 18 weighted stress signals; weights are editable live in Settings and instantly re-score the whole portfolio.
- **Lightweight, hackathon-friendly** — no Docker, Redis, Celery, Kafka or RabbitMQ.

---

## Tech stack

**Frontend:** Next.js, TypeScript, Tailwind CSS, shadcn-style components, Framer Motion, React Query, React Hook Form, Zod, Recharts, Lucide.
**Backend:** FastAPI, SQLAlchemy, JWT, REST. **Database:** SQLite (default, zero-config) or MySQL.
**AI:** OpenAI ChatGPT (optional, wording only). **ML:** deterministic weighted engine (extendable with scikit-learn / XGBoost / LightGBM via `requirements-ml.txt`).

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- (Optional) **MySQL 8+**

---

## 1) Backend setup

```bash
cd backend
python -m pip install -r requirements.txt
copy .env.example .env          # (Windows)  |  cp .env.example .env (macOS/Linux)
```

**Generate the demo dataset** (1,000 borrowers, ~100k transactions, 10 branches, 8 industries):

```bash
python -m app.seed.generate_data          # full dataset
python -m app.seed.generate_data --small  # fast subset (~150 borrowers)
```

**Run the API:**

```bash
python -m uvicorn app.main:app --reload --port 8000
```

- API root: http://127.0.0.1:8000
- Interactive docs: http://127.0.0.1:8000/docs

### Using MySQL instead of SQLite

Set `DATABASE_URL` in `backend/.env`, then re-seed:

```
DATABASE_URL=mysql+pymysql://user:password@localhost:3306/insightiq
```

### Enabling ChatGPT explanations (optional)

Add your key to `backend/.env`:

```
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

Without a key, the platform automatically uses the built-in template narrator.

---

## 2) Frontend setup

```bash
cd frontend
npm install
copy .env.local.example .env.local   # (Windows) | cp .env.local.example .env.local
npm run dev
```

Open http://localhost:3000

---

## Demo accounts

All accounts use the password **`Insight@123`**.

| Role                  | Email                       |
| --------------------- | --------------------------- |
| Administrator         | admin@insightiq.bank        |
| Executive             | executive@insightiq.bank    |
| Branch Manager        | manager@insightiq.bank      |
| Relationship Manager  | rm@insightiq.bank           |
| Risk Officer          | risk@insightiq.bank         |

---

## Features

- **Executive Dashboard** — portfolio value, exposure, expected NPA, risk distribution, industry/branch/region performance, emerging risks, recovery pipeline, AI executive summary.
- **Borrowers** — searchable, filterable, sortable, paginated directory.
- **Borrower Profile** — score gauge, driver radar, financial time-series (income, cash flow, balance, GST, UPI, withdrawals), risk timeline & forecast, AI risk explanation + RM briefing, alerts, recommended actions, notes.
- **Credit Stress Engine** — 0–100 score across 5 bands (Healthy → Critical) from 18 configurable weighted signals.
- **Early Warning System** — rule-based alerts with priority, severity, confidence and recommended action.
- **Recommendation Engine** — proactive actions driven by dominant stress drivers.
- **Scenario Simulator** — what-if levers (salary, business, interest rate, EMI restructuring, tenure) with new score, recovery probability and projected trend.
- **Analytics** — portfolio trend, forecast, loan/industry/region distributions, expected loss, branch performance.
- **AI Insights** — natural-language portfolio findings (worded by AI, computed by the engine).
- **Reports** — Portfolio / Risk / Branch / Executive / Borrower, exportable to **PDF** and **Excel** client-side.
- **Settings** — live scoring-weight editor with instant re-scoring, theme toggle, role management, system status.

---

## Extensibility

The architecture is ready for: Fraud Detection, AML Monitoring, Churn Prediction, Deposit Leakage, Graph-based Risk, Document Intelligence, Voice Assistant, and Real-time Streaming Analytics.
