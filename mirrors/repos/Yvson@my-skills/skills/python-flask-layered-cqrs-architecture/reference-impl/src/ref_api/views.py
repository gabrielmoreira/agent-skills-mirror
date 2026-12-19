"""Thin views/blueprints (SKILL.md §4.4): authorize → validate → delegate → jsonify. No logic."""

from dataclasses import asdict
from uuid import UUID

from flask import Blueprint, current_app, g, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from ref_application.config import make_post_handlers
from ref_application.post.command import CreatePostCommand, GetAllPostsQuery, GetFeedQuery, PublishPostCommand
from ref_persistence.repositories import SqlAlchemyPostRepository, SqlAlchemyUnitOfWork

posts_bp = Blueprint("posts", __name__)
health_bp = Blueprint("health", __name__)


def _handlers():
    # One session per request, closed by teardown_appcontext (see app.py).
    if not hasattr(g, "db_session"):
        g.db_session = current_app.extensions["db_session"]()
    session = g.db_session
    return make_post_handlers(
        SqlAlchemyPostRepository(session),
        SqlAlchemyUnitOfWork(session),
        _current_user(session),
    )


def _current_user(_session):
    class _CurrentUser:
        def user_id(self) -> UUID:
            from flask_jwt_extended import get_jwt_identity
            return UUID(str(get_jwt_identity()))

        def has_role(self, role: str) -> bool:
            claims = get_jwt()
            groups = claims.get("groups") or claims.get("roles") or []
            return role in groups

    return _CurrentUser()


@health_bp.get("/health/live")
def live():
    return jsonify(status="ok"), 200


@health_bp.get("/health/ready")
def ready():
    return jsonify(status="ok"), 200


@posts_bp.get("")
@jwt_required()
def get_all():
    result = _handlers().get_all(GetAllPostsQuery())
    return jsonify(asdict(result)), 200


@posts_bp.get("/feed")
@jwt_required(optional=True)
def get_feed():
    result = _handlers().get_feed(GetFeedQuery())
    return jsonify(asdict(result)), 200


@posts_bp.post("")
@jwt_required()
def create():
    data = request.get_json(force=True)
    cmd = CreatePostCommand(
        title=data.get("title", ""),
        slug=data.get("slug", ""),
        summary=data.get("summary", ""),
        body=data.get("body", ""),
    )
    result = _handlers().create(cmd)
    return jsonify(asdict(result)), 200


@posts_bp.post("/<uuid:post_id>/publish")
@jwt_required()
def publish(post_id: UUID):
    result = _handlers().publish(PublishPostCommand(id=post_id))
    return jsonify(asdict(result)), 200
