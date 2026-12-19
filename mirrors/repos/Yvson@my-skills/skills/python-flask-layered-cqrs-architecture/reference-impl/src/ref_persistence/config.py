"""Persistence wiring (SKILL.md §4.5): engine/session factory."""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


def database_url() -> str:
    if os.getenv("DATABASE_URL"):
        return os.environ["DATABASE_URL"]
    host = os.getenv("PGHOST", "localhost")
    port = os.getenv("PGPORT", "5432")
    db = os.getenv("PGDATABASE", "refdb")
    user = os.getenv("PGUSER", "ref")
    password = os.getenv("PGPASSWORD", "ref")
    return f"postgresql+psycopg://{user}:{password}@{host}:{port}/{db}"


def make_session_factory(url: str | None = None):
    engine = create_engine(url or database_url(), pool_pre_ping=True)
    return sessionmaker(bind=engine, expire_on_commit=False)
