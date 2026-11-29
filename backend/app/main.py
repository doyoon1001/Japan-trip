"""FastAPI application entrypoint."""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import itinerary, trips
from app.routers.auth import router as auth_router

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="Japan Trip Planner API",
    description="일본 여행 일정 생성/저장 API (AI 일정 생성 + DB CRUD)",
    version="0.3.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 개발 중에는 모두 허용
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(itinerary.router)
app.include_router(trips.router)


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/", tags=["health"])
def root():
    return {"service": "japan-trip-planner", "docs": "/docs", "health": "/health"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}
