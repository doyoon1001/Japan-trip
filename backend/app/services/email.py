"""Gmail SMTP 메일 발송.

.env 에 SMTP_USER / SMTP_PASSWORD(구글 '앱 비밀번호')가 없으면 메일을 보내지 않고
내용을 서버 로그에 남긴다. 설정 전에도 개발 테스트가 가능하도록 하기 위함.
"""

import logging
import os
import smtplib
from email.message import EmailMessage

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER", "")
# 구글 앱 비밀번호는 'abcd efgh ijkl mnop'처럼 공백이 섞여 표시되므로 공백을 제거한다.
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "").replace(" ", "")
MAIL_FROM = os.getenv("MAIL_FROM") or SMTP_USER


def is_configured() -> bool:
    return bool(SMTP_USER and SMTP_PASSWORD)


def send_email(to: str, subject: str, body: str) -> None:
    """메일을 보낸다. 실패해도 예외를 밖으로 던지지 않는다(BackgroundTasks에서 호출됨)."""
    if not is_configured():
        logger.warning(
            "SMTP 미설정 — 메일을 보내지 않고 로그로 대신합니다.\nTo: %s\nSubject: %s\n%s",
            to, subject, body,
        )
        return

    msg = EmailMessage()
    msg["From"] = MAIL_FROM
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
            smtp.login(SMTP_USER, SMTP_PASSWORD)
            smtp.send_message(msg)
        logger.info("메일 발송 완료: to=%s subject=%s", to, subject)
    except Exception:
        logger.exception("메일 발송 실패: to=%s", to)
