from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.common import find_user, now
from app.config import get_settings
from app.db import get_db
from app.quests.progression import PATHS, default_values

bearer = HTTPBearer(auto_error=False)


def new_user(clerk_id: str, name: str | None, avatar_url: str | None, config: dict) -> dict:
    return {
        "authId": clerk_id,
        "companyId": None,
        "name": name or "TableQuest user",
        "avatarUrl": avatar_url,
        "role": "user",
        "department": None,
        "settings": default_values(config["settings"]),
        "progress": {path: {"totalXp": 0} for path in PATHS},
        "desk": {"level": 0, "lastMovement": None, "traveled": 0},
        "device": None,
        "reminders": [],
        "createdAt": now(),
    }


@lru_cache
def _jwks_client() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(f"{get_settings().clerk_issuer}/.well-known/jwks.json")


def _unauthorized() -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                         detail="Invalid or missing session token",
                         headers={"WWW-Authenticate": "Bearer"})


def get_clerk_id(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    if creds is None:
        raise _unauthorized()
    settings = get_settings()
    try:
        key = _jwks_client().get_signing_key_from_jwt(creds.credentials).key
        claims = jwt.decode(creds.credentials, key, algorithms=["RS256"],
                            issuer=settings.clerk_issuer,
                            options={"require": ["sub", "exp", "iss"]})
    except jwt.PyJWTError:
        raise _unauthorized()
    if claims.get("azp") and claims["azp"] not in settings.cors_origins:
        raise _unauthorized()
    return claims["sub"]


async def get_current_user(clerk_id: str = Depends(get_clerk_id), db=Depends(get_db)) -> dict:
    user = await find_user(db, clerk_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="User not found, call /login first")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admins only")
    return user


ClerkId = Annotated[str, Depends(get_clerk_id)]
CurrentUser = Annotated[dict, Depends(get_current_user)]
Admin = Annotated[dict, Depends(require_admin)]
