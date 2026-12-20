"""App factory ONLY (SKILL.md §4.1): settings + routers + error handlers. No business logic."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ref_api.config import get_settings
from ref_api.errors import register_errorhandlers
from ref_api.routers import health_router, posts_router
from ref_persistence.config import make_session_factory
from ref_persistence.models import Base


def create_app(session_factory=None) -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="ref-api")
    app.state.settings = settings
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    factory = session_factory or make_session_factory()
    app.state.session_factory = factory
    if session_factory is None:
        # Dev/test convenience: create tables when no Alembic migration has run.
        # Production uses Alembic migrations as a release job (§13.4) — never create_all.
        session = factory()
        Base.metadata.create_all(bind=session.get_bind())
        session.close()

    register_errorhandlers(app)
    app.include_router(health_router)
    app.include_router(posts_router)
    return app


# Uvicorn entrypoint (SKILL.md §4.1): uvicorn ref_api.main:app.
# Lazy so importing this module in tests does not connect to a database.
app = None


def get_app() -> FastAPI:
    global app
    if app is None:
        app = create_app()
    return app
