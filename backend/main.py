"""Backward-compatible entrypoint.

실제 앱은 app/main.py 에 있다. 아래처럼 기동할 수 있다:
    uvicorn app.main:app --reload
    # 또는 루트에서:
    uvicorn main:app --reload
"""

from app.main import app  # noqa: F401

if __name__ == "__main__":
    import os

    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
    )
