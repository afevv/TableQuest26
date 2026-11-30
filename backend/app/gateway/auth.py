from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings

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
