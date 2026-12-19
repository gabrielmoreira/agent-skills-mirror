"""Integration tests against a real PostgreSQL container (SKILL.md §8).

Requires DOCKER_API_VERSION>=1.40 with Docker 29+ (set in CI env).

One shared container per suite; tables truncated before each test; test JWTs minted in fixtures.
"""

import uuid

import pytest
from flask_jwt_extended import create_access_token
from sqlalchemy import text
from testcontainers.community.postgres import PostgresContainer

from ref_api.app import create_app
from ref_persistence.config import make_session_factory
from ref_persistence.models import Base


@pytest.fixture(scope="session")
def postgres():
    with PostgresContainer("postgres:16-alpine") as pg:
        yield pg.get_connection_url().replace("postgresql+psycopg2://", "postgresql+psycopg://")


@pytest.fixture()
def app(postgres):
    factory = make_session_factory(postgres)
    # Create schema via SQLAlchemy metadata (Alembic owns prod schema, §13.4).
    session = factory()
    Base.metadata.create_all(bind=session.get_bind())
    session.close()
    application = create_app("development", session_factory=factory)
    yield application
    session = factory()
    session.execute(text("TRUNCATE TABLE posts"))
    session.commit()
    session.close()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def token(app):
    with app.app_context():
        return create_access_token(identity="00000000-0000-0000-0000-000000000001", additional_claims={"groups": ["USER"]})


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


def test_health_and_readiness_return_200(client):
    assert client.get("/health/live").status_code == 200
    assert client.get("/health/ready").status_code == 200


def test_create_then_feed_returns_post(client, token):
    created = client.post(
        "/api/v1/posts",
        json={"title": "Valid Title", "slug": "valid-title", "summary": "Summary text", "body": "Body content"},
        headers=_auth(token),
    )
    assert created.status_code == 200, created.get_json()
    assert created.get_json()["title"] == "Valid Title"

    feed = client.get("/api/v1/posts/feed")
    assert feed.status_code == 200
    assert isinstance(feed.get_json()["posts"], list)


def test_create_with_invalid_body_returns_400(client, token):
    response = client.post(
        "/api/v1/posts",
        json={"title": "ab", "slug": "ab", "summary": "ab", "body": "ab"},
        headers=_auth(token),
    )
    assert response.status_code == 400
