"""Pydantic schemas for request/response validation."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import Place, Trip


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


class TripCreate(TripBase):
    """POST /trips — 일정 저장. AI 생성 결과를 그대로 저장하는 데도 쓴다."""

    places: list[PlaceCreate] = []


class TripUpdate(BaseModel):
    """PUT /trips/{id} — 부분 수정. places를 보내면 기존 장소를 전부 교체."""

    title: str | None = Field(None, max_length=200)
    destination: str | None = Field(None, max_length=100)
    start_date: date | None = None
    end_date: date | None = None
    days: int | None = Field(None, ge=1)
    theme: str | None = Field(None, max_length=100)
    itinerary: str | None = None
    places: list[PlaceCreate] | None = None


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


# Re-export so routers can import from one place
__all__ = [
    "Place",
    "Trip",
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
]
