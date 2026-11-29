"""Integration test for the auth API (register, login, me).

Run from backend/:
    PYTHON_DOTENV_DISABLED=1 .venv/bin/python test_auth.py

Uses FastAPI TestClient against a throwaway SQLite DB in a temp directory
(no server, no Postgres, no OpenAI key).
"""

import os
import sys
import tempfile
from datetime import datetime, timedelta, timezone

os.environ.pop("DATABASE_URL", None)
os.environ.pop("OPENAI_API_KEY", None)
os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ.setdefault("JWT_SECRET_KEY", "test-secret")

# database.py uses sqlite:///./trip.db -> isolate it in a temp dir.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(tempfile.mkdtemp())

from fastapi.testclient import TestClient  # noqa: E402
from jose import jwt  # noqa: E402

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services import auth as auth_service  # noqa: E402

init_db()
client = TestClient(app)


def check(name, resp, expected):
    ok = resp.status_code == expected
    print(f"{'PASS' if ok else 'FAIL'}  {name}  -> {resp.status_code} (expected {expected})")
    if not ok:
        print(resp.text)
        raise SystemExit(1)
    return resp


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


USER = {"email": "user@example.com", "password": "password123", "nickname": "여행자"}

# --- register ---
r = check("POST /auth/register", client.post("/auth/register", json=USER), 201)
body = r.json()
assert body["token_type"] == "bearer", body
assert body["access_token"], body
assert body["user"]["email"] == USER["email"] and body["user"]["nickname"] == USER["nickname"], body
assert "password" not in body["user"] and "password_hash" not in body["user"], body
assert body["user"]["created_at"], body
register_token = body["access_token"]
user_id = body["user"]["id"]

claims = jwt.decode(register_token, auth_service.SECRET_KEY, algorithms=[auth_service.ALGORITHM])
assert claims["sub"] == str(user_id) and claims["email"] == USER["email"] and "exp" in claims, claims

# duplicate email
check("POST /auth/register (duplicate email -> 409)", client.post("/auth/register", json=USER), 409)

# validation
check(
    "POST /auth/register (short password -> 422)",
    client.post("/auth/register", json={**USER, "email": "b@example.com", "password": "short"}),
    422,
)
check(
    "POST /auth/register (empty nickname -> 422)",
    client.post("/auth/register", json={**USER, "email": "c@example.com", "nickname": ""}),
    422,
)
check(
    "POST /auth/register (missing fields -> 422)",
    client.post("/auth/register", json={"email": "d@example.com"}),
    422,
)

# password stored hashed
from app.database import SessionLocal  # noqa: E402
from app.models import User  # noqa: E402

with SessionLocal() as db:
    stored = db.get(User, user_id)
    assert stored.password_hash != USER["password"], "password must be hashed"
    assert stored.password_hash.startswith("$2"), stored.password_hash
print("    password stored as bcrypt hash")

# --- login ---
r = check(
    "POST /auth/login",
    client.post("/auth/login", json={"email": USER["email"], "password": USER["password"]}),
    200,
)
login_token = r.json()["access_token"]
assert r.json()["user"]["id"] == user_id, r.json()

check(
    "POST /auth/login (wrong password -> 401)",
    client.post("/auth/login", json={"email": USER["email"], "password": "wrongpass1"}),
    401,
)
check(
    "POST /auth/login (unknown email -> 401)",
    client.post("/auth/login", json={"email": "nobody@example.com", "password": USER["password"]}),
    401,
)
check("POST /auth/login (missing fields -> 422)", client.post("/auth/login", json={}), 422)

# --- me ---
for label, tok in (("register token", register_token), ("login token", login_token)):
    r = check(f"GET /auth/me ({label})", client.get("/auth/me", headers=bearer(tok)), 200)
    assert r.json()["id"] == user_id and r.json()["email"] == USER["email"], r.json()

r = client.get("/auth/me")
assert r.status_code in (401, 403), r.status_code  # HTTPBearer: 401 on newer FastAPI, 403 on older
print(f"PASS  GET /auth/me (no header -> {r.status_code})")

r = check("GET /auth/me (garbage token -> 401)", client.get("/auth/me", headers=bearer("not.a.jwt")), 401)
assert r.headers.get("www-authenticate") == "Bearer", r.headers

forged = jwt.encode(
    {"sub": str(user_id), "email": USER["email"], "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
    "wrong-secret",
    algorithm="HS256",
)
check("GET /auth/me (wrong signature -> 401)", client.get("/auth/me", headers=bearer(forged)), 401)

expired = jwt.encode(
    {"sub": str(user_id), "email": USER["email"], "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
    auth_service.SECRET_KEY,
    algorithm=auth_service.ALGORITHM,
)
check("GET /auth/me (expired token -> 401)", client.get("/auth/me", headers=bearer(expired)), 401)

no_sub = jwt.encode(
    {"email": USER["email"], "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
    auth_service.SECRET_KEY,
    algorithm=auth_service.ALGORITHM,
)
check("GET /auth/me (token without sub -> 401)", client.get("/auth/me", headers=bearer(no_sub)), 401)

ghost = auth_service.create_access_token(99999, "ghost@example.com")
check("GET /auth/me (deleted/unknown user -> 401)", client.get("/auth/me", headers=bearer(ghost)), 401)

# --- second user is isolated ---
r = check(
    "POST /auth/register (second user)",
    client.post("/auth/register", json={"email": "two@example.com", "password": "password456", "nickname": "둘"}),
    201,
)
r = check("GET /auth/me (second user)", client.get("/auth/me", headers=bearer(r.json()["access_token"])), 200)
assert r.json()["email"] == "two@example.com" and r.json()["id"] != user_id, r.json()

print("\nAll auth tests passed")
