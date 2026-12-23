"""AI 일정 생성 router — POST /generate-itinerary (로그인 필요)."""

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies import get_current_user
from app.models import User
from app.schemas import ItineraryRequest
from app.services.ai import generate_itinerary

router = APIRouter(
    tags=["itinerary"],
    dependencies=[Depends(get_current_user)],
)


@router.post("/generate-itinerary", summary="AI 여행 일정 생성")
async def generate_itinerary_endpoint(
    request: ItineraryRequest,
    current_user: User = Depends(get_current_user),
):
    """OpenAI로 테마 기반 일본 여행 일정을 생성한다.

    OpenAI 비용이 발생하므로 로그인한 사용자만 호출할 수 있다. (OPENAI_API_KEY 필요)
    """
    try:
        itinerary = await generate_itinerary(request.destination, request.days, request.theme)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    return {"itinerary": itinerary}
