"""Smoke test for the japan-trip backend API.

Run from backend/:
    .venv/bin/python test_api.py

Uses FastAPI TestClient against an in-memory SQLite DB (no server, no OpenAI key).
"""

import os
import sys
import tempfile

os.environ.pop("DATABASE_URL", None)
os.environ.pop("OPENAI_API_KEY", None)
os.environ["PYTHON_DOTENV_DISABLED"] = "1"
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-smoke-test")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_tmpdir = tempfile.mkdtemp()
os.chdir(_tmpdir)

from fastapi.testclient import TestClient  # noqa: E402

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.auth import create_access_token  # noqa: E402
from app.models import User, Base  # noqa: E402
from app.database import SessionLocal  # noqa: E402

init_db()

# Create a test user and generate auth headers
db = SessionLocal()
test_user = User(email="smoke@example.com", password_hash="dummy", nickname="스모크")
db.add(test_user)
db.commit()
db.refresh(test_user)
user_id = test_user.id
db.close()

token = create_access_token(user_id, "smoke@example.com")
auth_headers = {"Authorization": f"Bearer {token}"}

client = TestClient(app)


def check(name, resp, expected):
    ok = resp.status_code == expected
    print(f"{'PASS' if ok else 'FAIL'}  {name}  -> {resp.status_code} (expected {expected})")
    if not ok:
        print(resp.text)
        raise SystemExit(1)
    return resp


# health
r = check("GET /health", client.get("/health"), 200)
print("   ", r.json())

# --- Auth enforcement: unauthenticated requests must be rejected (401/403) ---
for method, path, body in (
    ("GET", "/trips", None),
    ("POST", "/trips", {"title": "무인증", "destination": "도쿄", "days": 1, "places": []}),
    ("GET", "/trips/1", None),
    ("PUT", "/trips/1", {"title": "무인증 수정"}),
    ("DELETE", "/trips/1", None),
    ("POST", "/generate-itinerary", {"destination": "도쿄", "days": 2, "theme": "미식"}),
):
    resp = client.request(method, path, json=body)
    assert resp.status_code in (401, 403), f"{method} {path} should require auth, got {resp.status_code}"
    print(f"PASS  {method} {path} (unauthenticated)  -> {resp.status_code}")

# create trip with places (simulating a saved AI itinerary)
payload = {
    "title": "교토 사찰 2일",
    "destination": "교토",
    "days": 2,
    "theme": "사찰",
    "itinerary": "1일차: 기요미즈데라 → 2일차: 긴카쿠지",
    "places": [
        {"name": "기요미즈데라", "day": 1, "visit_order": 1, "latitude": 34.9949, "longitude": 135.7850},
        {"name": "긴카쿠지", "day": 2, "visit_order": 1, "latitude": 35.0394, "longitude": 135.7292},
    ],
}
r = check("POST /trips", client.post("/trips", json=payload, headers=auth_headers), 201)
trip = r.json()
assert trip["id"] == 1 and len(trip["places"]) == 2, trip
print("   created trip id:", trip["id"], "places:", len(trip["places"]))

# second trip, no places
r = check("POST /trips (no places)", client.post("/trips", json={**payload, "title": "오사카", "destination": "오사카", "places": []}, headers=auth_headers), 201)

# list
r = check("GET /trips", client.get("/trips", headers=auth_headers), 200)
items = r.json()
assert len(items) == 2 and {i["place_count"] for i in items} == {2, 0}, items
print("   list:", [(i["id"], i["destination"], i["place_count"]) for i in items])

# get one
r = check("GET /trips/1", client.get("/trips/1", headers=auth_headers), 200)
assert [p["name"] for p in r.json()["places"]] == ["기요미즈데라", "긴카쿠지"]

# update
r = check("PUT /trips/1", client.put("/trips/1", json={"title": "교토 사찰 2일 (수정)", "days": 3}, headers=auth_headers), 200)
assert r.json()["title"] == "교토 사찰 2일 (수정)" and r.json()["days"] == 3
assert len(r.json()["places"]) == 2  # places untouched when omitted

# update replacing places
r = check("PUT /trips/1 (replace places)", client.put("/trips/1", json={"places": [
    {"name": "후시미이나리", "day": 1, "visit_order": 1, "latitude": 34.9671, "longitude": 135.7727},
]}, headers=auth_headers), 200)
assert [p["name"] for p in r.json()["places"]] == ["후시미이나리"]

# 404s
check("GET /trips/999", client.get("/trips/999", headers=auth_headers), 404)
check("PUT /trips/999", client.put("/trips/999", json={"title": "x"}, headers=auth_headers), 404)
check("DELETE /trips/999", client.delete("/trips/999", headers=auth_headers), 404)

# --- Cross-user authorization (IDOR protection) ---
db2 = SessionLocal()
other_user = User(email="other@example.com", password_hash="dummy", nickname="타사용자")
db2.add(other_user)
db2.commit()
db2.refresh(other_user)
other_token = create_access_token(other_user.id, "other@example.com")
db2.close()
other_headers = {"Authorization": f"Bearer {other_token}"}

r = check("GET /trips (other user sees empty list)", client.get("/trips", headers=other_headers), 200)
assert r.json() == [], f"other user should not see test_user's trips: {r.json()}"
check("GET /trips/1 (other user -> 404)", client.get("/trips/1", headers=other_headers), 404)
check("PUT /trips/1 (other user -> 404)", client.put("/trips/1", json={"title": "탈취 시도"}, headers=other_headers), 404)
check("DELETE /trips/1 (other user -> 404)", client.delete("/trips/1", headers=other_headers), 404)

# generate-itinerary without key -> 503, server keeps working (now requires auth)
r = check(
    "POST /generate-itinerary (no OPENAI_API_KEY)",
    client.post("/generate-itinerary", json={"destination": "도쿄", "days": 3, "theme": "애니메이션"}, headers=auth_headers),
    503,
)
print("   detail:", r.json()["detail"][:60], "...")

# delete
r = check("DELETE /trips/2", client.delete("/trips/2", headers=auth_headers), 204)
r = check("GET /trips (after delete)", client.get("/trips", headers=auth_headers), 200)
assert [t["id"] for t in r.json()] == [1]

# --- Edge case: 날짜 역전 ---
r = check(
    "POST /trips (end_date < start_date → 422)",
    client.post("/trips", json={
        **payload,
        "title": "날짜 역전 테스트",
        "start_date": "2027-03-10",
        "end_date": "2027-03-05",
    }, headers=auth_headers),
    422,
)
print("   date validation:", r.json()["detail"][0]["msg"])

# --- Edge case: places=None vs places=[] ---
r = check("POST /trips (for places test)", client.post("/trips", json={
    **payload,
    "title": "places 치환 테스트",
    "places": [
        {"name": "센소지", "day": 1, "visit_order": 1, "latitude": 35.7148, "longitude": 139.7967},
    ],
}, headers=auth_headers), 201)
tid = r.json()["id"]

# places 생략(None) → 기존 장소 유지
r = check("PUT /trips (places omitted → preserved)", client.put(f"/trips/{tid}", json={"title": "수정됨"}, headers=auth_headers), 200)
assert len(r.json()["places"]) == 1, "places 생략 시 기존 장소가 사라지면 안 됨"

# places=[] → 전체 삭제
r = check("PUT /trips (places=[] → all deleted)", client.put(f"/trips/{tid}", json={"places": []}, headers=auth_headers), 200)
assert len(r.json()["places"]) == 0, "places=[] 시 장소가 모두 삭제되어야 함"

print("\nAll smoke tests passed ✅")
