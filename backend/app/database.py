"""Database engine and session setup.

DATABASE_URL 환경 변수가 설정되어 있으면 PostgreSQL을 사용하고,
없으면 로컬 개발용으로 SQLite(sqlite:///./trip.db)로 폴백한다.
"""

import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    # PostgreSQL (or any other SQLAlchemy-supported DB via URL)
    if DATABASE_URL.startswith("postgres://"):
        # SQLAlchemy 1.4+ requires postgresql:// scheme
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)
    if DATABASE_URL.startswith("postgresql://"):
        # 기본 드라이버(psycopg v3) 대신 psycopg2를 명시한다.
        # requirements.txt 는 psycopg2-binary 이다.
        DATABASE_URL = DATABASE_URL.replace(
            "postgresql://", "postgresql+psycopg2://", 1
        )
    engine_kwargs = {"pool_pre_ping": True}
else:
    # Local development fallback
    DATABASE_URL = "sqlite:///./trip.db"
    engine_kwargs = {"connect_args": {"check_same_thread": False}}

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: yield a DB session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create tables from ORM models (idempotent)."""
    # Import models so they are registered on Base.metadata before create_all.
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
