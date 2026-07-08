import os
from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central application configuration, loaded from environment / .env."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "InsightIQ"
    api_v1_prefix: str = "/api"

    # Database — defaults to zero-config SQLite; set DATABASE_URL for MySQL.
    database_url: Optional[str] = None

    # Security
    secret_key: str = "change-this-super-secret-key-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    # Explainable AI
    openai_api_key: Optional[str] = None
    openai_model: str = "gpt-4o-mini"

    # CORS
    frontend_origin: str = "http://localhost:3000"

    @property
    def is_serverless(self) -> bool:
        return bool(os.environ.get("VERCEL"))

    @property
    def sqlalchemy_url(self) -> str:
        if self.database_url:
            return self.database_url
        if self.is_serverless:
            # Vercel's filesystem is read-only except for /tmp.
            return "sqlite:////tmp/insightiq.db"
        return "sqlite:///./insightiq.db"

    @property
    def auto_seed(self) -> bool:
        # Seed a small demo dataset on startup when running serverless
        # (or when explicitly requested via AUTO_SEED=1).
        return self.is_serverless or os.environ.get("AUTO_SEED") == "1"

    @property
    def ai_enabled(self) -> bool:
        return bool(self.openai_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
