# Japan Trip 🇯🇵

일본 여행 플래너 앱 백엔드 — AI 기반 여행 일정 생성과 일정 관리 API.

## 기능

- **AI 일정 생성** (`POST /generate-itinerary`): OpenAI API로 목적지·일수·테마에 맞는 여행 일정 생성
- **여행 일정 CRUD**: AI가 생성한 일정을 저장하고 조회/수정/삭제
  - `POST /trips` — 일정 저장 (장소 목록 포함)
  - `GET /trips` — 일정 목록 조회
  - `GET /trips/{id}` — 일정 상세 조회 (장소 전체 포함)
  - `PUT /trips/{id}` — 일정 수정 (장소 전체 치환)
  - `DELETE /trips/{id}` — 일정 삭제 (장소는 CASCADE로 함께 삭제)
- **장소 좌표 데이터**: 위도/경도 저장 — 추후 지도 API(Google/Kakao) 연동 대비

## 기술 스택

| 구분 | 기술 |
|---|---|
| 프레임워크 | FastAPI (Python 3.12) |
| DB | PostgreSQL 16 (개발 폴백: SQLite) |
| ORM | SQLAlchemy 2.x |
| AI | OpenAI API (gpt-4o) |
| 테스트 | FastAPI TestClient 스모크 테스트 |

## 시작하기

### 1. 의존성 설치

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일을 열어 값 작성:

```env
# AI 일정 생성에 필요 (CRUD 엔드포인트는 키 없이도 동작)
OPENAI_API_KEY=sk-...

# 미설정 시 로컬 SQLite(./trip.db)로 폴백
DATABASE_URL=postgresql://trip_user:trip_password@localhost:5432/japan_trip
```

### 3. PostgreSQL 실행 (선택 — 없으면 SQLite 사용)

```bash
docker run -d --name japan-trip-db \
  -e POSTGRES_USER=trip \
  -e POSTGRES_PASSWORD=trip \
  -e POSTGRES_DB=japan_trip \
  -p 5432:5432 postgres:16
```

`.env`의 `DATABASE_URL`을 `postgresql://trip:trip@localhost:5432/japan_trip`으로 설정.

### 4. 서버 실행

```bash
uvicorn app.main:app --reload
```

- API 문서: http://localhost:8000/docs (Swagger UI)
- 헬스 체크: http://localhost:8000/health

테이블(`trips`, `places`)은 서버 시작 시 자동 생성됩니다.

## 테스트

```bash
cd backend
python test_api.py   # 인메모리 SQLite 대상, 14개 시나리오
```

## 프로젝트 구조

```
backend/
├── app/
│   ├── main.py          # FastAPI 앱
│   ├── database.py      # 엔진/세션 (DATABASE_URL 기반 분기)
│   ├── models.py        # ORM: trips, places
│   ├── schemas.py       # Pydantic 스키마
│   ├── routers/
│   │   ├── itinerary.py # POST /generate-itinerary (AI)
│   │   └── trips.py     # /trips CRUD
│   └── services/
│       └── ai.py        # OpenAI 연동
├── main.py              # app.main 재-export (uvicorn main:app 호환)
├── test_api.py          # CRUD 스모크 테스트
└── requirements.txt
```

## 로드맵

- [ ] 프론트엔드 연동 (일정/지도/채팅 탭 UI)
- [ ] 지도 API 연동 (Google/Kakao)
- [ ] 사용자 인증
