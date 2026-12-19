"""App factory ONLY (SKILL.md §4.1): config + extensions + blueprints. No business logic."""

from flask import Flask, g
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from ref_api.config import get_config
from ref_api.errors import register_errorhandlers
from ref_api.views import health_bp, posts_bp
from ref_persistence.config import make_session_factory
from ref_persistence.models import Base


def create_app(config_name: str | None = None, session_factory=None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(get_config(config_name))

    JWTManager(app)
    CORS(app)

    # Persistence wiring: session factory on extensions (views/handlers use it per-request).
    factory = session_factory or make_session_factory()
    app.extensions["db_session"] = factory
    if session_factory is None:
        # Dev/test convenience: create tables when no Alembic migration has run.
        # Production uses Alembic migrations as a release job (§13.4) — never create_all.
        with app.app_context():
            from sqlalchemy import create_engine
            engine = factory().get_bind()
            Base.metadata.create_all(bind=engine)

    @app.teardown_appcontext
    def _close_session(exc=None):
        session = g.pop("db_session", None)
        if session is not None:
            if exc is not None:
                session.rollback()
            session.close()

    register_errorhandlers(app)
    app.register_blueprint(health_bp)
    app.register_blueprint(posts_bp, url_prefix="/api/v1/posts")
    return app
