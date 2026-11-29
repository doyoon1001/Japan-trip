"""Smoke test for the japan-trip backend API.

Run from backend/:
    .venv/bin/python test_api.py

Uses FastAPI TestClient against an in-memory SQLite DB (no server, no OpenAI key).
"""

import os
import tempfile

os.environ.pop("DATABASE_URL", None)
os.environ.pop("OPENAI_API_KEY", None)

_tmpdir = tempfile.mkdtemp()
os.environ["SQLITE_PATH"] = _tmpdir  # informational; database.py uses ./trip.db

from fastapi.testclient import TestClient  # noqa: E402

from app.database import init_db  # noqa: E402
from app.main import app  # noqa: E402

init_db()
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
r = check("POST /trips", client.post("/trips", json=payload), 201)
trip = r.json()
assert trip["id"] == 1 and len(trip["places"]) == 2, trip
print("   created trip id:", trip["id"], "places:", len(trip["places"]))

# second trip, no places
r = check("POST /trips (no places)", client.post("/trips", json={**payload, "title": "오사카", "destination": "오사카", "places": []}), 201)

# list
r = check("GET /trips", client.get("/trips"), 200)
items = r.json()
assert len(items) == 2 and {i["place_count"] for i in items} == {2, 0}, items
print("   list:", [(i["id"], i["destination"], i["place_count"]) for i in items])

# get one
r = check("GET /trips/1", client.get("/trips/1"), 200)
assert [p["name"] for p in r.json()["places"]] == ["기요미즈데라", "긴카쿠지"]

# update
r = check("PUT /trips/1", client.put("/trips/1", json={"title": "교토 사찰 2일 (수정)", "days": 3}), 200)
assert r.json()["title"] == "교토 사찰 2일 (수정)" and r.json()["days"] == 3
assert len(r.json()["places"]) == 2  # places untouched when omitted

# update replacing places
r = check("PUT /trips/1 (replace places)", client.put("/trips/1", json={"places": [
    {"name": "후시미이나리", "day": 1, "visit_order": 1, "latitude": 34.9671, "longitude": 135.7727},
]}), 200)
assert [p["name"] for p in r.json()["places"]] == ["후시미이나리"]

# 404s
check("GET /trips/999", client.get("/trips/999"), 404)
check("PUT /trips/999", client.put("/trips/999", json={"title": "x"}), 404)
check("DELETE /trips/999", client.delete("/trips/999"), 404)

# generate-itinerary without key -> 503, server keeps working
r = check(
    "POST /generate-itinerary (no OPENAI_API_KEY)",
    client.post("/generate-itinerary", json={"destination": "도쿄", "days": 3, "theme": "애니메이션"}),
    503,
)
print("   detail:", r.json()["detail"][:60], "...")

# delete
r = check("DELETE /trips/2", client.delete("/trips/2"), 204)
r = check("GET /trips (after delete)", client.get("/trips"), 200)
assert [t["id"] for t in r.json()] == [1]

# --- Edge case: 날짜 역전 ---
r = check(
    "POST /trips (end_date < start_date → 422)",
    client.post("/trips", json={
        **payload,
        "title": "날짜 역전 테스트",
        "start_date": "2027-03-10",
        "end_date": "2027-03-05",
    }),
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
}), 201)
tid = r.json()["id"]

# places 생략(None) → 기존 장소 유지
r = check("PUT /trips (places omitted → preserved)", client.put(f"/trips/{tid}", json={"title": "수정됨"}), 200)
assert len(r.json()["places"]) == 1, "places 생략 시 기존 장소가 사라지면 안 됨"

# places=[] → 전체 삭제
r = check("PUT /trips (places=[] → all deleted)", client.put(f"/trips/{tid}", json={"places": []}), 200)
assert len(r.json()["places"]) == 0, "places=[] 시 장소가 모두 삭제되어야 함"

print("\nAll smoke tests passed ✅")
