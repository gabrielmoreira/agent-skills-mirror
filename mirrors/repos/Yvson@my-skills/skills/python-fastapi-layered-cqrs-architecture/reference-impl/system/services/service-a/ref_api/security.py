"""JWT bearer dependency + CurrentUserPort adapter (SKILL.md §4.4/§7).

Prefer user_id/has_role only — exposing JWT claims is a known leak (SKILL.md §9).
"""

from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request

from ref_api.config import Settings


class CurrentUser:
    def __init__(self, user_id: UUID, roles: list[str]):
        self._user_id = user_id
        self._roles = roles

    def user_id(self) -> UUID:
        return self._user_id

    def has_role(self, role: str) -> bool:
        return role in self._roles


def _decode(request: Request, settings: Settings) -> dict:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    try:
        return jwt.decode(header[7:], settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError as ex:
        raise HTTPException(status_code=401, detail=f"Invalid token: {ex}") from ex


def get_current_user(request: Request, settings: Settings = Depends(lambda: None)) -> CurrentUser:
    # settings injected via app.state in main.create_app; fallback to env settings.
    from ref_api.config import get_settings

    claims = _decode(request, settings or get_settings())
    roles = claims.get("groups") or claims.get("roles") or []
    return CurrentUser(UUID(str(claims["sub"])), list(roles))


def get_optional_user(request: Request) -> CurrentUser | None:
    from ref_api.config import get_settings

    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    try:
        claims = _decode(request, get_settings())
    except HTTPException:
        return None
    roles = claims.get("groups") or claims.get("roles") or []
    return CurrentUser(UUID(str(claims["sub"])), list(roles))
