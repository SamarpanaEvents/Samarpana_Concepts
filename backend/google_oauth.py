import base64
import hashlib
import os
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode
from uuid import uuid4

import httpx
import jwt
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse

from db import connection, one
from security import JWT_ALGORITHM, set_auth_cookies

router = APIRouter(prefix="/api/auth/google")
STATE_COOKIE = "samarpana_google_state"
STATE_PATH = "/api/auth/google/callback"
STATE_TTL = 600


def settings():
    names = ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI", "FRONTEND_URL")
    values = tuple(os.environ.get(name, "").strip() for name in names)
    if not all(values):
        raise HTTPException(status_code=503, detail="Google sign-in is not configured")
    return values


@router.get("/start")
async def start_google():
    client_id, _, redirect_uri, _ = settings()
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    session = jwt.encode(
        {
            "state": state,
            "verifier": verifier,
            "type": "google_oauth",
            "exp": datetime.now(timezone.utc) + timedelta(seconds=STATE_TTL),
        },
        os.environ["JWT_SECRET"],
        algorithm=JWT_ALGORITHM,
    )
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    })
    response = RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}", status_code=303)
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        STATE_COOKIE, session, max_age=STATE_TTL, path=STATE_PATH,
        httponly=True, secure=True, samesite="lax",
    )
    return response


async def google_profile(code, verifier, client_id, secret, redirect_uri):
    async with httpx.AsyncClient(timeout=10) as client:
        token = await client.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "client_id": client_id,
            "client_secret": secret,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
            "code_verifier": verifier,
        })
        token.raise_for_status()
        profile = await client.get(
            "https://openidconnect.googleapis.com/v1/userinfo",
            headers={"Authorization": f"Bearer {token.json()['access_token']}"},
        )
        profile.raise_for_status()
        return profile.json()


async def find_or_create_user(profile):
    subject = profile["sub"]
    email = profile["email"].lower()
    async with connection() as conn:
        user = await one(
            "select * from samarpana.users where google_subject = %s", (subject,), conn=conn
        )
        if user:
            return user
        user = await one("""
            insert into samarpana.users (user_id, email, name, role, picture, google_subject)
            values (%s, %s, %s, 'family', %s, %s)
            on conflict do nothing returning *
        """, (
            f"user_{uuid4().hex[:12]}", email, profile.get("name") or email.split("@", 1)[0],
            profile.get("picture"), subject,
        ), conn=conn)
        if not user and email.endswith("@gmail.com"):
            # Preserve legacy Google-only family accounts when Google owns the email domain.
            user = await one("""
                update samarpana.users set google_subject = %s
                where email = %s and role = 'family' and password_hash is null and google_subject is null
                returning *
            """, (subject, email), conn=conn)
        return user or await one(
            "select * from samarpana.users where google_subject = %s", (subject,), conn=conn
        )


@router.get("/callback")
async def google_callback(request: Request, code: str = "", state: str = "", error: str = ""):
    client_id, secret, redirect_uri, frontend_url = settings()
    frontend_url = frontend_url.rstrip("/")

    def redirect(path):
        response = RedirectResponse(frontend_url + path, status_code=303)
        response.headers["Cache-Control"] = "no-store"
        response.delete_cookie(STATE_COOKIE, path=STATE_PATH, httponly=True, secure=True, samesite="lax")
        return response

    try:
        session = jwt.decode(
            request.cookies.get(STATE_COOKIE, ""),
            os.environ["JWT_SECRET"],
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "state", "verifier", "type"]},
        )
        valid_state = session["type"] == "google_oauth" and secrets.compare_digest(
            session["state"].encode(), state.encode()
        )
    except jwt.InvalidTokenError:
        valid_state = False
    if not valid_state or error or not code:
        return redirect("/login?google_error=failed")

    try:
        profile = await google_profile(code, session["verifier"], client_id, secret, redirect_uri)
    except (httpx.HTTPError, KeyError, ValueError):
        return redirect("/login?google_error=failed")
    if not profile.get("sub") or not profile.get("email") or profile.get("email_verified") is not True:
        return redirect("/login?google_error=failed")

    user = await find_or_create_user(profile)
    if not user:
        return redirect("/login?google_error=existing")
    destination = {"admin": "/concierge", "vendor": "/vendor-dashboard"}.get(user["role"], "/")
    response = redirect(destination)
    set_auth_cookies(response, user["user_id"], user["email"], user.get("session_version", 0))
    return response
