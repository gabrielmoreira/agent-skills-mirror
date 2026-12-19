"""Problem JSON errorhandlers (SKILL.md §7): translate once, RFC 7807."""

from flask import Flask, jsonify

from ref_application.shared.errors import EntityNotFoundError
from ref_domain.errors import DomainException


def _problem(status: int, title: str, detail: str = ""):
    body = {"title": title, "status": status}
    if detail:
        body["detail"] = detail
    return jsonify(body), status


def register_errorhandlers(app: Flask) -> None:
    @app.errorhandler(EntityNotFoundError)
    def handle_not_found(ex: EntityNotFoundError):
        return _problem(404, "Not Found", str(ex))

    @app.errorhandler(DomainException)
    def handle_domain(ex: DomainException):
        return _problem(400, "Bad Request", str(ex))

    @app.errorhandler(404)
    def handle_404(ex):
        return _problem(404, "Not Found")

    @app.errorhandler(Exception)
    def handle_unexpected(ex: Exception):
        app.logger.exception("Unhandled error")
        return _problem(500, "Internal Server Error", str(ex))
