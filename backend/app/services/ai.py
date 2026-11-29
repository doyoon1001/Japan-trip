"""OpenAI 기반 일정 생성 서비스."""

import logging
import os

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

_client = None


def _get_client():
    """AsyncOpenAI 클라이언트를 lazily 생성한다.

    OPENAI_API_KEY 없이도 앱이 기동되어야 하므로, import 시점이 아닌
    실제 호출 시점에 클라이언트를 만들고 키가 없으면 명확한 예외를 던진다.
    """
    global _client
    if _client is None:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError(
                "OPENAI_API_KEY is not set. Set it in .env (see .env.example) "
                "to use the AI itinerary generator."
            )
        from openai import AsyncOpenAI

        _client = AsyncOpenAI(api_key=api_key)
    return _client


async def generate_itinerary(destination: str, days: int, theme: str) -> str:
    """테마 기반 일본 여행 일정을 생성한다. (async — 이벤트 루프 블로킹 없음)"""
    prompt = f"""
    당신은 전문 여행 가이드입니다.
    {destination}으로 {days}일간 여행을 가려고 합니다.
    테마는 '{theme}'입니다.
    이 테마에 맞는 효율적인 하루 단위 여행 일정을 짜주세요.
    """

    client = _get_client()
    response = await client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": prompt}],
    )
    return response.choices[0].message.content
