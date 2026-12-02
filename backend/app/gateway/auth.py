from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.common import find_user
from app.config import get_settings
from app.db import get_db

bearer = HTTPBearer(auto_error=False)


@lru_cache
def _jwks_client() -> jwt.PyJWKClient:
    # Clerk's public keys; PyJWKClient caches them after the first request.
    return jwt.PyJWKClient(f"{get_settings().clerk_issuer}/.well-known/jwks.json")


def _unauthorized() -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                         detail="Invalid or missing session token",
                         headers={"WWW-Authenticate": "Bearer"})


def get_clerk_id(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    """Verifies the Clerk session token and returns the Clerk user id (e.g. user_2abc...)."""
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
    # azp = the site that requested the token; only accept our own frontend.
    if claims.get("azp") and claims["azp"] not in settings.cors_origins:
        raise _unauthorized()
    return claims["sub"]


async def get_current_user(clerk_id: str = Depends(get_clerk_id), db=Depends(get_db)) -> dict:
    """The signed-in user, found from the token. The frontend calls /auth/login first."""
    user = await find_user(db, clerk_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                            detail="User not found, call /auth/login first")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admins only")
    return user
