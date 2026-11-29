"""AI 일정 생성 router — 기존 POST /generate-itinerary 엔드포인트를 그대로 유지."""

from fastapi import APIRouter, HTTPException

from app.schemas import ItineraryRequest
from app.services.ai import generate_itinerary

router = APIRouter(tags=["itinerary"])


@router.post("/generate-itinerary", summary="AI 여행 일정 생성")
async def generate_itinerary_endpoint(request: ItineraryRequest):
    """OpenAI로 테마 기반 일본 여행 일정을 생성한다. (OPENAI_API_KEY 필요)"""
    try:
        itinerary = await generate_itinerary(request.destination, request.days, request.theme)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"itinerary": itinerary}
