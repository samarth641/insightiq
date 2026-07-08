from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.routes import (
    ai_insights,
    alerts,
    analytics,
    auth,
    borrowers,
    dashboard,
    meta,
    portfolio,
    reports,
    scenario,
    search,
    settings as settings_route,
)
from app.core.config import settings
from app.core.database import Base, engine

# Import models so metadata is registered before create_all.
import app.models  # noqa: F401

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="InsightIQ API",
    description="AI-powered Enterprise Credit Intelligence Platform",
    version=__version__,
)

app.add_middleware(
    CORSMiddleware,
    # Auth uses a stateless Bearer token (no cookies), so a wildcard origin is
    # safe here and lets any deployed frontend talk to the API.
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

_prefix = settings.api_v1_prefix
for module in (
    auth,
    dashboard,
    borrowers,
    portfolio,
    alerts,
    analytics,
    ai_insights,
    scenario,
    reports,
    settings_route,
    search,
    meta,
):
    app.include_router(module.router, prefix=_prefix)


_seed_checked = False


def _ensure_seeded() -> None:
    """Seed a compact demo dataset once per process (serverless first boot).

    Runs lazily so it works even where ASGI lifespan events don't fire
    (as in some serverless wrappers).
    """
    global _seed_checked
    if _seed_checked or not settings.auto_seed:
        _seed_checked = True
        return
    _seed_checked = True
    try:
        from app.seed.generate_data import seed_if_empty

        seed_if_empty()
    except Exception as exc:  # pragma: no cover - never block requests
        print(f"[auto-seed] skipped: {exc}")


@app.middleware("http")
async def _auto_seed_middleware(request, call_next):
    if not _seed_checked:
        _ensure_seeded()
    return await call_next(request)


@app.on_event("startup")
def _auto_seed_startup() -> None:
    _ensure_seeded()


@app.get("/")
def root() -> dict:
    return {
        "name": "InsightIQ API",
        "version": __version__,
        "docs": "/docs",
        "ai_enabled": settings.ai_enabled,
    }


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
