import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import HTTPException, Request

from db import one

JWT_ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user_id: str, email: str, session_version: int = 0) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access", "ver": session_version}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str, session_version: int = 0) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh", "ver": session_version}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def set_auth_cookies(response, user_id: str, email: str, session_version: int = 0) -> None:
    response.set_cookie(key="access_token", value=create_access_token(user_id, email, session_version), httponly=True, secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=create_refresh_token(user_id, session_version), httponly=True, secure=True, samesite="none", max_age=604800, path="/")


def public_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k not in {"password_hash", "google_subject", "session_version"}}


def _bearer(request: Request) -> str:
    auth = request.headers.get("Authorization", "")
    return auth[7:] if auth.startswith("Bearer ") else ""


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token") or _bearer(request)
    if token:
        try:
            payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
            if payload.get("type") == "access":
                user = await one("select * from samarpana.users where user_id = %s", (payload["sub"],))
                if not user or payload.get("ver", 0) != user.get("session_version", 0):
                    raise HTTPException(status_code=401, detail="Invalid session")
                return public_user(user)
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            pass

    st = request.cookies.get("session_token")
    if not st:
        st = _bearer(request)
    if st:
        sess = await one("select * from samarpana.user_sessions where session_token = %s", (st,))
        if not sess:
            raise HTTPException(status_code=401, detail="Invalid session")
        exp = sess["expires_at"]
        if isinstance(exp, str):
            exp = datetime.fromisoformat(exp)
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        user = await one("select * from samarpana.users where user_id = %s", (sess["user_id"],))
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return public_user(user)

    raise HTTPException(status_code=401, detail="Not authenticated")
