
import re
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator


PHONE_RE = re.compile(r"^\+[1-9]\d{6,14}$")


class SignupRequest(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    signal_number: str = Field(min_length=8, max_length=20)

    @field_validator("signal_number")
    @classmethod
    def validate_signal(cls, v: str) -> str:
        v = v.strip()
        if not PHONE_RE.match(v):
            raise ValueError("signal_number must be E.164 international format, e.g. +14155551234")
        return v

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        v = v.strip()
        if not re.fullmatch(r"[A-Za-z0-9_.-]{3,32}", v):
            raise ValueError("username must be 3-32 chars (letters, digits, _ . -)")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class VerifyOtpRequest(BaseModel):
    challenge_id: str
    otp: str = Field(min_length=4, max_length=10)


class SignupInitResponse(BaseModel):
    pending_id: str
    expires_in: int
    message: str = "Verification code sent to your Signal number"


class SignupVerifyRequest(BaseModel):
    pending_id: str
    otp: str = Field(min_length=4, max_length=10)


class UserOut(BaseModel):
    id: str
    email: str
    username: str
    signal_number: str
    created_at: datetime


class LoginResponse(BaseModel):
    challenge_id: str
    expires_in: int
    message: str = "OTP sent to your Signal number"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MessageResponse(BaseModel):
    message: str
