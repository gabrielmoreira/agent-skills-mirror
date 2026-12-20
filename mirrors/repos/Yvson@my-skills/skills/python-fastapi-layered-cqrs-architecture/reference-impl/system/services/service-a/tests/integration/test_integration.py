"""Integration tests against a real PostgreSQL container (SKILL.md §8).

Requires DOCKER_API_VERSION>=1.40 with Docker 29+ (set in CI env).

One shared container per suite; tables truncated before each test; test JWTs minted in fixtures.
"""

import uuid
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from testcontainers.community.postgres import PostgresContainer

from ref_api.config import get_settings
from ref_api.main import create_app
from ref_persistence.config import make_session_factory
from ref_persistence.models import Base

SECRET = get_settings().jwt_secret_key


def _token(subject: str = "00000000-0000-0000-0000-000000000001", roles=None) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": subject,
        "groups": roles or ["USER"],
        "iat": now,
        "exp": now + timedelta(hours=1),
    }
    return jwt.encode(payload, SECRET, algorithm="HS256")


@pytest.fixture(scope="session")
def postgres():
    with PostgresContainer("postgres:16-alpine") as pg:
        yield pg.get_connection_url().replace("postgresql+psycopg2://", "postgresql+psycopg://")


@pytest.fixture()
def app(postgres):
    factory = make_session_factory(postgres)
    session = factory()
    Base.metadata.create_all(bind=session.get_bind())
    session.close()
    application = create_app(session_factory=factory)
    yield application
    session = factory()
    session.execute(text("TRUNCATE TABLE posts"))
    session.commit()
    session.close()


@pytest.fixture()
def client(app):
    return TestClient(app, raise_server_exceptions=False)


def _auth(token: str):
    return {"Authorization": f"Bearer {token}"}


def test_health_and_readiness_return_200(client):
    assert client.get("/health/live").status_code == 200
    assert client.get("/health/ready").status_code == 200


def test_create_then_feed_returns_post(client):
    token = _token()
    created = client.post(
        "/api/v1/posts",
        json={"title": "Valid Title", "slug": "valid-title", "summary": "Summary text", "body": "Body content"},
        headers=_auth(token),
    )
    assert created.status_code == 200, created.text
    assert created.json()["title"] == "Valid Title"

    feed = client.get("/api/v1/posts/feed")
    assert feed.status_code == 200
    assert isinstance(feed.json()["posts"], list)


def test_create_with_invalid_body_returns_422(client):
    token = _token()
    response = client.post(
        "/api/v1/posts",
        json={"title": "ab", "slug": "ab", "summary": "ab", "body": "ab"},
        headers=_auth(token),
    )
    assert response.status_code == 422
