from fastapi import FastAPI
from pydantic import BaseModel
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class TripRequest(BaseModel):
    destination: str
    days: int
    theme: str

@app.post("/generate-itinerary")
async def generate_itinerary(request: TripRequest):
    prompt = f"""
    당신은 전문 여행 가이드입니다.
    {request.destination}으로 {request.days}일간 여행을 가려고 합니다.
    테마는 '{request.theme}'입니다.
    이 테마에 맞는 효율적인 하루 단위 여행 일정을 짜주세요.
    """

    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": prompt}]
    )

    return {"itinerary": response.choices[0].message.content}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
