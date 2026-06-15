
import os
import logging
import httpx

logger = logging.getLogger(__name__)

SIGNAL_CLI_REST_URL = (os.environ.get("SIGNAL_CLI_REST_URL") or "").rstrip("/")
SIGNAL_SENDER_NUMBER = (os.environ.get("SIGNAL_SENDER_NUMBER") or "").strip()
SIGNAL_TIMEOUT_SECONDS = float(os.environ.get("SIGNAL_TIMEOUT_SECONDS", "10"))


def _format_message(otp: str) -> str:
    return f"Your verification code is: {otp}"


async def send_otp_via_signal(recipient_number: str, otp: str) -> bool:
    """Send the OTP to `recipient_number` (E.164). Returns True if delivered via
    signal-cli-rest-api; False if it was logged-only (no transport configured or transport error)."""
    message = _format_message(otp)

    if not SIGNAL_CLI_REST_URL or not SIGNAL_SENDER_NUMBER:
        logger.warning(
            "[SIGNAL] signal-cli not configured. OTP for %s = %s (logged only).",
            recipient_number, otp,
        )
        return False

    url = f"{SIGNAL_CLI_REST_URL}/v2/send"
    payload = {
        "message": message,
        "number": SIGNAL_SENDER_NUMBER,
        "recipients": [recipient_number],
    }
    headers = {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
        "User-Agent": "signal-mfa-poc/1.0",
    }
    try:
        async with httpx.AsyncClient(timeout=SIGNAL_TIMEOUT_SECONDS) as client:
            r = await client.post(url, json=payload, headers=headers)
        if 200 <= r.status_code < 300:
            logger.info("[SIGNAL] OTP sent to %s via signal-cli-rest-api.", recipient_number)
            return True
        logger.error("[SIGNAL] signal-cli responded %s: %s", r.status_code, r.text)
        logger.warning("[SIGNAL] Falling back to log. OTP for %s = %s", recipient_number, otp)
        return False
    except Exception as e:
        logger.error("[SIGNAL] Transport error (%s): %s", type(e).__name__, e)
        logger.warning("[SIGNAL] Falling back to log. OTP for %s = %s", recipient_number, otp)
        return False
