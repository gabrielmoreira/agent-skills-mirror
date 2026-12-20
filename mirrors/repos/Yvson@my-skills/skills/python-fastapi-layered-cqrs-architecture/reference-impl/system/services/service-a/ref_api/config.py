"""FastAPI settings (SKILL.md §4.2/§4.3): pydantic-settings, secrets via env only (§13.5)."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    jwt_secret_key: str = "dev-only-change-me"
    jwt_algorithm: str = "HS256"


def get_settings() -> Settings:
    return Settings()
