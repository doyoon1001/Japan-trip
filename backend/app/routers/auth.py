"""Auth router — 회원가입/로그인/내 정보 + 비밀번호 재설정."""

import os

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import (
    MessageOut,
    PasswordForgotRequest,
    PasswordResetRequest,
    TokenOut,
    UserLogin,
    UserOut,
    UserRegister,
)
from app.services.auth import (
    RESET_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    create_reset_token,
    hash_password,
    read_reset_token,
    reset_fingerprint_matches,
    verify_password,
)
from app.services.email import send_email

# 재설정 메일 속 링크가 가리킬 프론트엔드 주소
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=TokenOut,
    status_code=status.HTTP_201_CREATED,
    summary="회원가입",
)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """이메일과 비밀번호로 새 계정을 만들고 JWT를 반환한다."""
    existing = db.execute(
        select(User).where(User.email == payload.email)
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="이미 사용 중인 이메일입니다.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        nickname=payload.nickname,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut, summary="로그인")
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """이메일/비밀번호를 검증하고 JWT를 반환한다."""
    user = db.execute(
        select(User).where(User.email == payload.email)
    ).scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="이메일 또는 비밀번호가 올바르지 않습니다.",
        )

    token = create_access_token(user.id, user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut, summary="내 정보 조회")
def me(current_user: User = Depends(get_current_user)):
    """현재 로그인한 사용자의 정보를 반환한다."""
    return current_user


_FORGOT_MESSAGE = "가입된 이메일이라면 비밀번호 재설정 링크를 보냈습니다. 메일함을 확인해 주세요."


@router.post("/password/forgot", response_model=MessageOut, summary="비밀번호 재설정 메일 요청")
def forgot_password(
    payload: PasswordForgotRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """재설정 링크를 메일로 보낸다.

    가입 여부를 외부에 노출하지 않도록, 이메일이 없어도 항상 같은 응답을 준다.
    메일 발송은 응답 이후 백그라운드에서 처리한다.
    """
    email = payload.email.strip()
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is not None:
        token = create_reset_token(user.id, user.password_hash)
        link = f"{FRONTEND_URL.rstrip('/')}/reset-password?token={token}"
        body = (
            f"{user.nickname}님, 안녕하세요.\n\n"
            "아래 링크에서 새 비밀번호를 설정해 주세요. "
            f"링크는 {RESET_TOKEN_EXPIRE_MINUTES}분 동안, 한 번만 사용할 수 있습니다.\n\n"
            f"{link}\n\n"
            "직접 요청하지 않으셨다면 이 메일은 무시하셔도 됩니다."
        )
        background_tasks.add_task(send_email, user.email, "[Japan Trip] 비밀번호 재설정", body)
    return MessageOut(message=_FORGOT_MESSAGE)


@router.post("/password/reset", response_model=MessageOut, summary="비밀번호 재설정")
def reset_password(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    """메일로 받은 토큰을 검증하고 새 비밀번호로 바꾼다."""
    invalid = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="재설정 링크가 유효하지 않거나 만료되었습니다. 다시 요청해 주세요.",
    )
    try:
        user_id, fp = read_reset_token(payload.token)
    except ValueError:
        raise invalid

    user = db.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    # 비밀번호가 이미 바뀌었다면 지문이 달라져 같은 링크를 재사용할 수 없다.
    if user is None or not reset_fingerprint_matches(user.password_hash, fp):
        raise invalid

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return MessageOut(message="비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.")
