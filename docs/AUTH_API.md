# Auth API 명세

> **대상 서비스**: Japan Trip Planner API (`backend/`)  
> **인증 방식**: JWT (Bearer token) — access token 15분, refresh token 7일  
> **작성일**: 2026-11-29

---

## 목차

1. [JWT 정책](#1-jwt-정책)
2. [엔드포인트 목록](#2-엔드포인트-목록)
   - [POST /auth/register](#post-authregister)
   - [POST /auth/login](#post-authlogin)
   - [POST /auth/refresh](#post-authrefresh)
   - [POST /auth/logout](#post-authlogout)
   - [GET /auth/me](#get-authme)
3. [Pydantic 스키마 명세](#3-pydantic-스키마-명세)
4. [공통 에러 응답](#4-공통-에러-응답)
5. [Trips CRUD 인증 연동 변경점](#5-trips-crud-인증-연동-변경점)

---

## 1. JWT 정책

| 항목 | 값 |
|---|---|
| 알고리즘 | HS256 |
| Access token 만료 | **15분** (`exp = iat + 900`) |
| Refresh token 만료 | **7일** (`exp = iat + 604800`) |
| 전달 방식 | `Authorization: Bearer <access_token>` 헤더 |
| Refresh token 저장 | 서버 측 DB (무효화를 위해 `refresh_tokens` 테이블에 저장, revoke 가능) |
| 재발급 정책 | Refresh token 1회 사용 후 rotation — 새 access + 새 refresh 발급, 이전 refresh는 즉시 무효화 |

### Access Token Payload

```json
{
  "sub": "42",          // user_id (string)
  "email": "user@example.com",
  "type": "access",
  "iat": 1764000000,
  "exp": 1764000900
}
```

### Refresh Token Payload

```json
{
  "sub": "42",
  "type": "refresh",
  "jti": "550e8400-e29b-41d4-a716-446655440000",  // UUID, DB로 revoke 추적
  "iat": 1764000000,
  "exp": 1764604800
}
```

---

## 2. 엔드포인트 목록

### POST /auth/register

회원가입. 이메일 중복 시 409 반환.

**Request**

```
POST /auth/register
Content-Type: application/json
```

```json
{
  "email": "user@example.com",
  "password": "Str0ng!Pass",
  "nickname": "도윤"
}
```

**Response `201 Created`**

```json
{
  "id": 42,
  "email": "user@example.com",
  "nickname": "도윤",
  "created_at": "2026-11-29T17:30:00Z"
}
```

**에러**

| 상태 | 코드 | 조건 |
|---|---|---|
| 409 | `EMAIL_ALREADY_EXISTS` | 같은 이메일로 이미 가입된 계정이 있음 |
| 422 | — | Pydantic 유효성 검사 실패 (이메일 형식, 비밀번호 길이 등) |

---

### POST /auth/login

이메일·비밀번호 인증. 성공 시 access + refresh token 반환.

**Request**

```
POST /auth/login
Content-Type: application/json
```

```json
{
  "email": "user@example.com",
  "password": "Str0ng!Pass"
}
```

**Response `200 OK`**

```json
{
  "access_token": "<JWT>",
  "refresh_token": "<JWT>",
  "token_type": "bearer",
  "expires_in": 900
}
```

**에러**

| 상태 | 코드 | 조건 |
|---|---|---|
| 401 | `INVALID_CREDENTIALS` | 이메일 없음 또는 비밀번호 불일치 |
| 422 | — | 유효성 검사 실패 |

---

### POST /auth/refresh

Refresh token으로 새 access + refresh token 발급 (token rotation).

**Request**

```
POST /auth/refresh
Content-Type: application/json
```

```json
{
  "refresh_token": "<JWT>"
}
```

**Response `200 OK`**

```json
{
  "access_token": "<JWT>",
  "refresh_token": "<JWT>",
  "token_type": "bearer",
  "expires_in": 900
}
```

**에러**

| 상태 | 코드 | 조건 |
|---|---|---|
| 401 | `TOKEN_EXPIRED` | Refresh token 만료 |
| 401 | `TOKEN_INVALID` | 서명 불일치 또는 형식 오류 |
| 401 | `TOKEN_REVOKED` | 이미 사용됐거나 로그아웃된 토큰 |

---

### POST /auth/logout

Refresh token을 DB에서 revoke. Access token은 만료까지 유효하므로(15분) 클라이언트가 즉시 폐기해야 함.

> 필요 시 access token 블랙리스트(Redis TTL) 추가 가능. 현재 명세는 refresh revoke만 처리.

**Request**

```
POST /auth/logout
Authorization: Bearer <access_token>
Content-Type: application/json
```

```json
{
  "refresh_token": "<JWT>"
}
```

**Response `204 No Content`**

(본문 없음)

**에러**

| 상태 | 코드 | 조건 |
|---|---|---|
| 401 | `NOT_AUTHENTICATED` | Access token 누락 또는 만료 |
| 401 | `TOKEN_INVALID` | Refresh token 형식 오류 |

---

### GET /auth/me

현재 로그인된 유저 정보 조회.

**Request**

```
GET /auth/me
Authorization: Bearer <access_token>
```

**Response `200 OK`**

```json
{
  "id": 42,
  "email": "user@example.com",
  "nickname": "도윤",
  "created_at": "2026-11-29T17:30:00Z"
}
```

**에러**

| 상태 | 코드 | 조건 |
|---|---|---|
| 401 | `NOT_AUTHENTICATED` | Access token 누락 |
| 401 | `TOKEN_EXPIRED` | Access token 만료 |
| 401 | `TOKEN_INVALID` | 서명 불일치 |

---

## 3. Pydantic 스키마 명세

구현 시 `backend/app/schemas.py`에 아래 클래스를 추가한다.

```python
from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ── 회원가입 ────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    nickname: str = Field(..., min_length=1, max_length=50)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    nickname: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ── 로그인 / 토큰 ────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """access + refresh 토큰 발급 응답 (login, refresh 공통)."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int = 900           # access token TTL (초)


# ── 토큰 갱신 ────────────────────────────────────────────────────────────────

class RefreshRequest(BaseModel):
    refresh_token: str


# ── 로그아웃 ─────────────────────────────────────────────────────────────────

class LogoutRequest(BaseModel):
    refresh_token: str
```

### DB 모델 추가 (`backend/app/models.py`)

```python
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(200), nullable=False)
    nickname: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    trips: Mapped[list["Trip"]] = relationship(back_populates="owner", cascade="all, delete-orphan")


class RefreshToken(Base):
    """발급된 refresh token을 추적. jti로 revoke 가능."""
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    jti: Mapped[str] = mapped_column(String(36), unique=True, nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    revoked: Mapped[bool] = mapped_column(default=False, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
```

---

## 4. 공통 에러 응답

모든 에러는 아래 형식을 따른다.

```json
{
  "detail": {
    "code": "TOKEN_EXPIRED",
    "message": "Access token has expired."
  }
}
```

| code | HTTP | 설명 |
|---|---|---|
| `EMAIL_ALREADY_EXISTS` | 409 | 이메일 중복 |
| `INVALID_CREDENTIALS` | 401 | 이메일/비밀번호 불일치 |
| `NOT_AUTHENTICATED` | 401 | 토큰 누락 |
| `TOKEN_EXPIRED` | 401 | 토큰 만료 |
| `TOKEN_INVALID` | 401 | 토큰 서명/형식 오류 |
| `TOKEN_REVOKED` | 401 | 이미 revoke된 토큰 |

---

## 5. Trips CRUD 인증 연동 변경점

### 5-1. User-Trip 소유 관계

인증 도입 후 각 Trip은 생성한 유저에게 귀속된다. `trips` 테이블에 `owner_id` 컬럼을 추가한다.

```python
# models.py — Trip 클래스에 추가
owner_id: Mapped[int] = mapped_column(
    ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
)
owner: Mapped["User"] = relationship(back_populates="trips")
```

### 5-2. 각 엔드포인트별 인증 미들웨어 적용 여부

| 엔드포인트 | 메서드 | 인증 필요 | 변경 내용 |
|---|---|---|---|
| `POST /trips` | 생성 | ✅ 필요 | `owner_id = current_user.id` 로 저장 |
| `GET /trips` | 목록 | ✅ 필요 | `WHERE owner_id = current_user.id` 필터 추가 |
| `GET /trips/{id}` | 단건 조회 | ✅ 필요 | `owner_id` 불일치 시 403 반환 |
| `PUT /trips/{id}` | 수정 | ✅ 필요 | `owner_id` 불일치 시 403 반환 |
| `DELETE /trips/{id}` | 삭제 | ✅ 필요 | `owner_id` 불일치 시 403 반환 |
| `POST /generate-itinerary` | AI 일정 생성 | ✅ 필요 | 비용 과금 방지를 위해 인증 적용 |
| `POST /generate-itinerary/save` | AI 결과 저장 | ✅ 필요 | `owner_id` 자동 세팅 |
| `GET /` | health check | ❌ 불필요 | 변경 없음 |
| `GET /health` | health check | ❌ 불필요 | 변경 없음 |

### 5-3. FastAPI 의존성 주입 패턴

```python
# app/dependencies.py (신규 파일)
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.auth.jwt import decode_access_token  # 구현 예정

bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    token = credentials.credentials
    payload = decode_access_token(token)   # 만료·서명 오류 시 401 raise
    user = db.get(User, int(payload["sub"]))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user
```

```python
# routers/trips.py — 적용 예시
from app.dependencies import get_current_user
from app.models import User

@router.post("", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(
    payload: TripCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),   # ← 추가
):
    trip = Trip(**payload.model_dump(exclude={"places"}), owner_id=current_user.id)
    ...
```

### 5-4. 소유권 검사 헬퍼

```python
def _assert_owner(trip: Trip, current_user: User) -> None:
    if trip.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="이 일정에 대한 권한이 없습니다.",
        )
```

`GET /{id}`, `PUT /{id}`, `DELETE /{id}` 각각 `_get_trip_or_404` 호출 직후 `_assert_owner(trip, current_user)` 를 추가한다.

---

## 참고 라이브러리

```
python-jose[cryptography]  # JWT 서명/검증
passlib[bcrypt]            # 비밀번호 해싱
python-multipart           # (FastAPI OAuth2 form 사용 시)
```

`requirements.txt`에 추가 필요.
