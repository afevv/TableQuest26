"""Checks the Clerk login token, finds the logged-in user and checks for admins."""

from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.common import find_user, now
from app.config import get_settings
from app.db import Database
from app.quests.progression import default_values

settings = get_settings()
clerk_keys = jwt.PyJWKClient(f"{settings.clerk_issuer}/.well-known/jwks.json")
token_reader = HTTPBearer(auto_error=False)


def new_user(clerk_id: str, name: str | None, avatar_url: str | None, config: dict) -> dict:
    return {
        "authId": clerk_id,
        "name": name or "TableQuest user",
        "avatarUrl": avatar_url,
        "role": "user",
        "adminMode": False,
        "department": None,
        "settings": default_values(config["settings"]),
        "progress": {
            "exercise": {"totalXp": 0},
            "social": {"totalXp": 0},
        },
        "desk": {"traveled": 0},
        "deskId": settings.desk_id,
        "reminders": [],
        "createdAt": now(),
    }


def not_logged_in() -> HTTPException:
    return HTTPException(status_code=401, detail="Invalid or missing session token")


def get_clerk_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(token_reader),
) -> str:
    if credentials is None:
        raise not_logged_in()

    token = credentials.credentials
    try:
        key = clerk_keys.get_signing_key_from_jwt(token).key
        token_data = jwt.decode(
            token,
            key,
            algorithms=["RS256"],
            issuer=settings.clerk_issuer,
            options={"require": ["sub", "exp", "iss"]},
        )
    except jwt.PyJWTError:
        raise not_logged_in()

    website = token_data.get("azp")
    if website is not None and website not in settings.cors_origins:
        raise not_logged_in()

    return token_data["sub"]


ClerkId = Annotated[str, Depends(get_clerk_id)]


async def get_current_user(clerk_id: ClerkId, db: Database) -> dict:
    user = await find_user(db, clerk_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found, call /login first")
    return user


CurrentUser = Annotated[dict, Depends(get_current_user)]


async def require_admin(user: CurrentUser) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admins only")
    return user


Admin = Annotated[dict, Depends(require_admin)]
