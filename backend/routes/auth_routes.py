"""Auth + MFA routes mounted under /api/auth."""
import logging
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from slowapi import Limiter
from starlette.requests import Request as StarletteRequest


def _client_key(request: StarletteRequest) -> str:
    # Honor X-Forwarded-For from the k8s ingress so rate-limits apply per real client IP.
    xff = request.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "anonymous"

from database import get_db
from models import User, OtpChallenge, PendingSignup
from schemas import (
    SignupRequest, LoginRequest, VerifyOtpRequest,
    LoginResponse, TokenResponse, UserOut, MessageResponse,
    SignupInitResponse, SignupVerifyRequest,
)
from auth import (
    hash_password, verify_password, generate_otp, hash_otp, verify_otp_hash,
    create_access_token, get_current_user, OTP_TTL_SECONDS,
)
from signal_service import send_otp_via_signal

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])
limiter = Limiter(key_func=_client_key)


def _user_out(u: User) -> UserOut:
    return UserOut(
        id=u.id, email=u.email, username=u.username,
        signal_number=u.signal_number, created_at=u.created_at,
    )


@router.post("/signup/init", response_model=SignupInitResponse, status_code=202)
@limiter.limit("10/minute")
async def signup_init(request: Request, payload: SignupRequest, db: AsyncSession = Depends(get_db)):
    """Step 1 of signup: validate uniqueness, hash password, send OTP to the
    Signal number. The account is NOT created until /signup/verify succeeds."""
    existing = await db.execute(
        select(User).where((User.email == payload.email) | (User.username == payload.username))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email or username already registered")

    # Invalidate any prior pending rows for the same email (idempotent retry).
    prev = await db.execute(select(PendingSignup).where(PendingSignup.email == payload.email))
    for p in prev.scalars().all():
        await db.delete(p)

    otp = generate_otp()
    pending = PendingSignup(
        username=payload.username,
        email=payload.email,
        password_hash=hash_password(payload.password),
        signal_number=payload.signal_number,
        otp_hash=hash_otp(otp),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS),
    )
    db.add(pending)
    await db.commit()
    await db.refresh(pending)

    await send_otp_via_signal(payload.signal_number, otp)
    return SignupInitResponse(pending_id=pending.id, expires_in=OTP_TTL_SECONDS)


@router.post("/signup/verify", response_model=TokenResponse, status_code=201)
@limiter.limit("10/minute")
async def signup_verify(request: Request, payload: SignupVerifyRequest, db: AsyncSession = Depends(get_db)):
    """Step 2 of signup: validate the OTP, create the real user, drop the pending row,
    and immediately issue a JWT (the user already proved password + Signal ownership)."""
    res = await db.execute(select(PendingSignup).where(PendingSignup.id == payload.pending_id))
    pending = res.scalar_one_or_none()
    if not pending:
        raise HTTPException(status_code=404, detail="Pending signup not found or already used")

    exp = pending.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        await db.delete(pending)
        await db.commit()
        raise HTTPException(status_code=400, detail="Verification code expired. Please sign up again.")

    if pending.attempts >= 5:
        await db.delete(pending)
        await db.commit()
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please sign up again.")

    if not verify_otp_hash(payload.otp.strip(), pending.otp_hash):
        pending.attempts += 1
        await db.commit()
        raise HTTPException(status_code=400, detail="Invalid verification code")

    # Race: another request may have created the same email/username concurrently.
    existing = await db.execute(
        select(User).where((User.email == pending.email) | (User.username == pending.username))
    )
    if existing.scalar_one_or_none():
        await db.delete(pending)
        await db.commit()
        raise HTTPException(status_code=409, detail="Email or username already registered")

    user = User(
        email=pending.email,
        username=pending.username,
        password_hash=pending.password_hash,
        signal_number=pending.signal_number,
    )
    db.add(user)
    await db.delete(pending)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=_user_out(user))


@router.post("/signup", response_model=UserOut, status_code=201, deprecated=True)
@limiter.limit("10/minute")
async def signup(request: Request, payload: SignupRequest, db: AsyncSession = Depends(get_db)):
    # Check uniqueness
    existing = await db.execute(
        select(User).where((User.email == payload.email) | (User.username == payload.username))
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email or username already registered")

    user = User(
        email=payload.email,
        username=payload.username,
        password_hash=hash_password(payload.password),
        signal_number=payload.signal_number,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return _user_out(user)


@router.post("/login", response_model=LoginResponse)
@limiter.limit("5/minute")
async def login(request: Request, payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(User).where(User.email == payload.email))
    user = res.scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        # Constant-ish response time isn't required for PoC.
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Generate OTP, store hash + expiry, send via Signal
    otp = generate_otp()
    challenge = OtpChallenge(
        user_id=user.id,
        otp_hash=hash_otp(otp),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS),
        consumed=False,
    )
    db.add(challenge)
    await db.commit()
    await db.refresh(challenge)

    await send_otp_via_signal(user.signal_number, otp)

    return LoginResponse(challenge_id=challenge.id, expires_in=OTP_TTL_SECONDS)


@router.post("/verify-otp", response_model=TokenResponse)
@limiter.limit("10/minute")
async def verify_otp(request: Request, payload: VerifyOtpRequest, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(OtpChallenge).where(OtpChallenge.id == payload.challenge_id))
    challenge = res.scalar_one_or_none()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")
    if challenge.consumed:
        raise HTTPException(status_code=400, detail="OTP already used")
    # Normalize expires_at to aware UTC (SQLite stores naive)
    exp = challenge.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP expired")
    if not verify_otp_hash(payload.otp.strip(), challenge.otp_hash):
        raise HTTPException(status_code=400, detail="Invalid OTP")

    challenge.consumed = True
    await db.commit()

    res = await db.execute(select(User).where(User.id == challenge.user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=_user_out(user))


@router.get("/me", response_model=UserOut)
async def me(current: User = Depends(get_current_user)):
    return _user_out(current)


@router.post("/logout", response_model=MessageResponse)
async def logout(current: User = Depends(get_current_user)):
    # Stateless JWT — client discards the token.
    return MessageResponse(message="Logged out")
