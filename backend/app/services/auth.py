"""JWT 생성/검증 및 비밀번호 해싱 유틸리티."""

import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from jose import JWTError, jwt
from passlib.context import CryptContext

load_dotenv()

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
# 기본값을 두지 않는다. 알려진 값으로 서명하면 누구나 JWT를 위조할 수 있으므로,
# 설정이 없으면 서버가 아예 뜨지 않게 막는다.
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
if not SECRET_KEY or SECRET_KEY == "change-me-in-production":
    raise RuntimeError(
        "JWT_SECRET_KEY 가 설정되지 않았습니다. backend/.env 에 긴 무작위 문자열을 넣어 주세요.\n"
        '생성: python -c "import secrets; print(secrets.token_hex(32))"'
    )
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))  # 24h default

# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------
_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return _pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return _pwd_context.verify(plain, hashed)


# ---------------------------------------------------------------------------
# JWT
# ---------------------------------------------------------------------------

def create_access_token(user_id: int, email: str) -> str:
    """사용자 ID와 이메일을 담은 JWT 액세스 토큰을 생성한다."""
    expire = datetime.now(tz=timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    """JWT를 검증하고 payload를 반환한다. 유효하지 않으면 JWTError를 던진다."""
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


# ---------------------------------------------------------------------------
# Password reset token
# ---------------------------------------------------------------------------
# DB 컬럼을 추가하지 않는 stateless 방식. 토큰에 현재 비밀번호 해시의 지문(fp)을 넣어서,
# 비밀번호가 한 번 바뀌면 같은 토큰을 다시 쓸 수 없다(1회용).
RESET_TOKEN_EXPIRE_MINUTES = int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", "30"))
_RESET_PURPOSE = "pwd_reset"


def _password_fingerprint(password_hash: str) -> str:
    return hashlib.sha256(password_hash.encode()).hexdigest()[:16]


def create_reset_token(user_id: int, password_hash: str) -> str:
    expire = datetime.now(tz=timezone.utc) + timedelta(minutes=RESET_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "purpose": _RESET_PURPOSE,
        "fp": _password_fingerprint(password_hash),
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def read_reset_token(token: str) -> tuple[int, str]:
    """재설정 토큰을 검증하고 (user_id, fp)를 반환한다. 잘못되면 ValueError."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as e:
        raise ValueError("invalid or expired token") from e
    if payload.get("purpose") != _RESET_PURPOSE:
        raise ValueError("wrong token purpose")
    try:
        return int(payload["sub"]), str(payload["fp"])
    except (KeyError, ValueError) as e:
        raise ValueError("malformed token") from e


def reset_fingerprint_matches(password_hash: str, fp: str) -> bool:
    return hmac.compare_digest(_password_fingerprint(password_hash), fp)
