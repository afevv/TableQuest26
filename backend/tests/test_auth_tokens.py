"""Tests that only a valid Clerk token logs you in."""

import time

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app.users import auth

# Our own key pair: the private key signs fake tokens, the public key checks them.
PRIVATE_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
PUBLIC_KEY = PRIVATE_KEY.public_key()


# Pretends to be Clerk's key server and always gives back our public key.
class FakeKey:
    key = PUBLIC_KEY


class FakeClerkKeys:
    def get_signing_key_from_jwt(self, token):
        return FakeKey()


auth.clerk_keys = FakeClerkKeys()


def make_token(issuer=auth.settings.clerk_issuer, website=auth.settings.cors_origins[0], minutes_left=5):
    data = {"sub": "user_123", "iss": issuer, "azp": website, "exp": int(time.time()) + minutes_left * 60}
    return jwt.encode(data, PRIVATE_KEY, algorithm="RS256")


# Gives back the user id if the login works, or the error code if it fails.
def try_login(token):
    credentials = None
    if token is not None:
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    try:
        return auth.get_clerk_id(credentials)
    except HTTPException as error:
        return error.status_code


def test_valid_token_gives_user_id():
    assert try_login(make_token()) == "user_123"


def test_expired_token_gives_401():
    assert try_login(make_token(minutes_left=-5)) == 401


def test_token_from_another_issuer_gives_401():
    assert try_login(make_token(issuer="https://fake-issuer.com")) == 401


def test_token_for_another_website_gives_401():
    assert try_login(make_token(website="https://other-website.com")) == 401


def test_no_token_gives_401():
    assert try_login(None) == 401
