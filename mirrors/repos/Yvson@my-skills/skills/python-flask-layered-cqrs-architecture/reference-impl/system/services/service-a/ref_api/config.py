"""Flask config classes (SKILL.md §4.2/§4.3). Secrets via env only (§13.5)."""

import os


class BaseConfig:
    SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "dev-only-change-me")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", os.getenv("ISSUER_SIGNING_KEY", "dev-only-change-me"))
    JWT_IDENTITY_CLAIM = "sub"
    PROPAGATE_EXCEPTIONS = True


class DevelopmentConfig(BaseConfig):
    DEBUG = True


class StagingConfig(BaseConfig):
    DEBUG = False


class ProductionConfig(BaseConfig):
    DEBUG = False


def get_config(name: str | None = None):
    name = (name or os.getenv("FLASK_ENV", "development")).lower()
    return {
        "development": DevelopmentConfig,
        "staging": StagingConfig,
        "production": ProductionConfig,
    }.get(name, DevelopmentConfig)
