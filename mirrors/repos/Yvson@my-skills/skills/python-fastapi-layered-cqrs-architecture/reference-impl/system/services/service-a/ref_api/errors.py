"""Problem JSON exception handlers (SKILL.md §7): translate once, RFC 7807."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from ref_application.shared.errors import EntityNotFoundError
from ref_domain.errors import DomainException


def _problem(status: int, title: str, detail: str = "") -> JSONResponse:
    body: dict = {"title": title, "status": status}
    if detail:
        body["detail"] = detail
    return JSONResponse(status_code=status, content=body)


def register_errorhandlers(app: FastAPI) -> None:
    @app.exception_handler(EntityNotFoundError)
    async def handle_not_found(_: Request, ex: EntityNotFoundError):
        return _problem(404, "Not Found", str(ex))

    @app.exception_handler(DomainException)
    async def handle_domain(_: Request, ex: DomainException):
        return _problem(400, "Bad Request", str(ex))

    @app.exception_handler(Exception)
    async def handle_unexpected(_: Request, ex: Exception):
        return _problem(500, "Internal Server Error", str(ex))
