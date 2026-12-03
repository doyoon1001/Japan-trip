"""Pydantic schemas for request/response validation."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator


# ---------- Place ----------
class PlaceBase(BaseModel):
    name: str = Field(..., max_length=200, examples=["센소지템플"])
    day: int = Field(1, ge=1, description="몇 일차 일정에 포함되는지")
    visit_order: int = Field(0, ge=0, description="그날 일정에서의 방문 순서")
    description: str | None = None
    latitude: float = Field(..., ge=-90, le=90, description="위도")
    longitude: float = Field(..., ge=-180, le=180, description="경도")


class PlaceCreate(PlaceBase):
    pass


class PlaceUpdate(BaseModel):
    name: str | None = Field(None, max_length=200)
    day: int | None = Field(None, ge=1)
    visit_order: int | None = Field(None, ge=0)
    description: str | None = None
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)


class PlaceOut(PlaceBase):
    id: int
    trip_id: int

    model_config = ConfigDict(from_attributes=True)


# ---------- Trip ----------
class TripBase(BaseModel):
    title: str = Field(..., max_length=200, examples=["도쿄 3일 테마 여행"])
    destination: str = Field(..., max_length=100, examples=["도쿄"])
    start_date: date | None = None
    end_date: date | None = None
    days: int = Field(1, ge=1, description="여행 일수")
    theme: str | None = Field(None, max_length=100)
    itinerary: str | None = Field(None, description="AI가 생성한 일정 본문")

    @model_validator(mode="after")
    def validate_dates(self) -> "TripBase":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date는 start_date보다 같거나 늦어야 합니다.")
        return self


class TripCreate(TripBase):
    """POST /trips — 일정 저장. AI 생성 결과를 그대로 저장하는 데도 쓴다."""

    places: list[PlaceCreate] = []


class TripUpdate(BaseModel):
    """PUT /trips/{id} — 부분 수정.

    - `places` 필드를 **생략(None)**하면 기존 장소를 그대로 유지한다.
    - `places`를 **빈 배열(`[]`)**로 보내면 기존 장소를 전부 삭제한다.
    - `places`에 값을 넣으면 기존 장소를 전부 교체(전체 치환)한다.
    """

    title: str | None = Field(None, max_length=200)
    destination: str | None = Field(None, max_length=100)
    start_date: date | None = None
    end_date: date | None = None
    days: int | None = Field(None, ge=1)
    theme: str | None = Field(None, max_length=100)
    itinerary: str | None = None
    places: list[PlaceCreate] | None = Field(
        None,
        description=(
            "생략 시 기존 장소 유지 / "
            "빈 배열([]) 시 전체 삭제 / "
            "값 있으면 전체 교체"
        ),
    )

    @model_validator(mode="after")
    def validate_dates(self) -> "TripUpdate":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date는 start_date보다 같거나 늦어야 합니다.")
        return self


class TripOut(TripBase):
    id: int
    created_at: datetime
    updated_at: datetime
    places: list[PlaceOut] = []

    model_config = ConfigDict(from_attributes=True)


class TripListItem(BaseModel):
    """GET /trips 목록용 — places를 전부 내려보내지 않고 개수만."""

    id: int
    title: str
    destination: str
    start_date: date | None
    end_date: date | None
    days: int
    theme: str | None
    created_at: datetime
    place_count: int = 0

    model_config = ConfigDict(from_attributes=True)


# ---------- Generate itinerary ----------
class ItineraryRequest(BaseModel):
    destination: str
    days: int = Field(..., ge=1, le=30)
    theme: str


class ItinerarySaveRequest(TripCreate):
    """POST /generate-itinerary/save — /generate-itinerary 결과에 places 등을 붙여 저장."""


# ---------- Auth ----------
class UserRegister(BaseModel):
    email: str = Field(..., max_length=254, examples=["user@example.com"])
    password: str = Field(..., min_length=8, description="최소 8자")
    nickname: str = Field(..., min_length=1, max_length=50, examples=["여행자"])


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    nickname: str
    profile_image: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class PasswordForgotRequest(BaseModel):
    email: str = Field(..., max_length=254)


class PasswordResetRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8, description="최소 8자")


class MessageOut(BaseModel):
    message: str


# Re-export so routers can import from one place
__all__ = [
    "PlaceBase",
    "PlaceCreate",
    "PlaceUpdate",
    "PlaceOut",
    "TripBase",
    "TripCreate",
    "TripUpdate",
    "TripOut",
    "TripListItem",
    "ItineraryRequest",
    "ItinerarySaveRequest",
    "UserRegister",
    "UserLogin",
    "UserOut",
    "TokenOut",
]
