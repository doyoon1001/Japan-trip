"""SQLAlchemy ORM models: trips (여행 일정) and places (장소)."""

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Trip(Base):
    """여행 일정 한 건. AI가 생성한 일정 + 사용자가 수정한 내용을 저장한다."""

    __tablename__ = "trips"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    destination: Mapped[str] = mapped_column(String(100), nullable=False)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    days: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    theme: Mapped[str | None] = mapped_column(String(100), nullable=True)
    itinerary: Mapped[str | None] = mapped_column(Text, nullable=True)  # AI 생성 일정 본문
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    places: Mapped[list["Place"]] = relationship(
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="Place.day, Place.visit_order",
    )

    def __repr__(self) -> str:
        return f"<Trip id={self.id} destination={self.destination!r} days={self.days}>"


class Place(Base):
    """일정에 포함된 장소. 지도 표시용 위도/경도 좌표를 가진다."""

    __tablename__ = "places"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    trip_id: Mapped[int] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    day: Mapped[int] = mapped_column(Integer, nullable=False, default=1)  # 몇 일차인지
    visit_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 일정 내 순서
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)  # 위도
    longitude: Mapped[float] = mapped_column(Float, nullable=False)  # 경도

    trip: Mapped["Trip"] = relationship(back_populates="places")

    def __repr__(self) -> str:
        return f"<Place id={self.id} name={self.name!r} day={self.day}>"
