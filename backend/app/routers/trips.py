"""CRUD router for trips and their places.

모든 엔드포인트는 로그인이 필요하고, 본인이 만든 여행만 다룰 수 있다.
다른 사람의 여행은 존재 여부를 노출하지 않도록 404로 응답한다.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Place, Trip, User
from app.schemas import TripCreate, TripListItem, TripOut, TripUpdate

router = APIRouter(
    prefix="/trips",
    tags=["trips"],
    dependencies=[Depends(get_current_user)],
)


def _get_own_trip_or_404(trip_id: int, user: User, db: Session) -> Trip:
    trip = db.execute(
        select(Trip)
        .options(selectinload(Trip.places))
        .where(Trip.id == trip_id, Trip.user_id == user.id)
    ).scalar_one_or_none()
    if trip is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip {trip_id} not found",
        )
    return trip


@router.post(
    "",
    response_model=TripOut,
    status_code=status.HTTP_201_CREATED,
    summary="일정 저장 (AI 생성 결과 포함)",
)
def create_trip(
    payload: TripCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """일정을 저장한다. /generate-itinerary 결과를 itinerary 필드에 담아 저장하는 흐름을 포함."""
    trip = Trip(
        user_id=current_user.id,
        title=payload.title,
        destination=payload.destination,
        start_date=payload.start_date,
        end_date=payload.end_date,
        days=payload.days,
        theme=payload.theme,
        itinerary=payload.itinerary,
    )
    for p in payload.places:
        trip.places.append(Place(**p.model_dump()))
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return trip


@router.get("", response_model=list[TripListItem], summary="내 일정 목록 조회")
def list_trips(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(
            Trip,
            func.count(Place.id).label("place_count"),
        )
        .outerjoin(Place, Place.trip_id == Trip.id)
        .where(Trip.user_id == current_user.id)
        .group_by(Trip.id)
        .order_by(Trip.created_at.desc(), Trip.id.desc())
        .offset(skip)
        .limit(limit)
    )
    rows = db.execute(stmt).all()
    items = []
    for trip, place_count in rows:
        item = TripListItem.model_validate(trip)
        item.place_count = place_count
        items.append(item)
    return items


@router.get("/{trip_id}", response_model=TripOut, summary="일정 단건 조회")
def get_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_own_trip_or_404(trip_id, current_user, db)


@router.put("/{trip_id}", response_model=TripOut, summary="일정 수정")
def update_trip(
    trip_id: int,
    payload: TripUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = _get_own_trip_or_404(trip_id, current_user, db)

    data = payload.model_dump(exclude_unset=True)
    places = data.pop("places", None)

    for field, value in data.items():
        setattr(trip, field, value)

    if places is not None:
        # places를 보내면 기존 장소를 전부 교체 (전체 치환 정책, [] 이면 전체 삭제)
        trip.places = [Place(**p) for p in places]

    db.commit()
    db.refresh(trip)
    return trip


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT, summary="일정 삭제")
def delete_trip(
    trip_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip = _get_own_trip_or_404(trip_id, current_user, db)
    db.delete(trip)  # cascade로 places도 함께 삭제됨
    db.commit()
    return None
