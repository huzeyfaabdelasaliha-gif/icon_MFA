# Signal MFA PoC — PRD

## Original problem statement
Build a PoC web app demonstrating MFA using **Signal** as the OTP delivery
channel. Stack (per user choice): **FastAPI + Supabase + signal-cli-rest-api +
Docker Compose**. Pages: Sign Up, Login, OTP Verification, Protected
Dashboard. Tailwind CSS.

## Architecture (implemented)
- **Frontend**: React 19 + Tailwind + shadcn-style components + sonner toasts.
  Routes: `/signup`, `/login`, `/verify-otp`, `/dashboard` (protected).
- **Backend**: FastAPI on port 8001; routes under `/api/auth/*`.
  - `database.py` uses **SQLAlchemy + asyncpg** against **Supabase Transaction
    Pooler** (port 6543). Falls back to **SQLite (aiosqlite)** if
    `DATABASE_URL` is empty so dev preview always boots.
  - `models.py`: `User`, `OtpChallenge` (varchar(36) ids).
  - `auth.py`: bcrypt password hash; HMAC-SHA256 OTP hash; JWT HS256 (60 min).
  - `signal_service.py`: HTTP POST to `${SIGNAL_CLI_REST_URL}/v2/send`. If
    transport vars are empty/unreachable, OTP is logged to stdout (PoC mode).
  - `slowapi` rate-limits: signup 10/min, login 5/min, verify-otp 10/min,
    behind k8s ingress (X-Forwarded-For-aware key).
- **Supabase**: live; migrations applied
  (`/app/backend/migrations/001_init.sql`).
- **Docker**: `/app/docker-compose.yml`, `backend/Dockerfile`,
  `frontend/Dockerfile + nginx.conf`. `signal-cli` via
  `bbernhard/signal-cli-rest-api`.

## User personas
- End user: signs up with email/password + Signal phone number, logs in via
  password + 6-digit OTP delivered to Signal, lands on dashboard.
- Reviewer/instructor: validates security properties (hash, expiry,
  single-use, rate-limit).

## Core requirements (static)
- Password: bcrypt-hashed, never stored plain.
- OTP: 6 digits, HMAC-SHA256-hashed, TTL 300s, single-use (`consumed=true`).
- Rate-limit login & OTP verify.
- All secrets from env vars; no hard-coded keys.
- JWT session after MFA pass.

## Implemented (2026-02-09)
- [x] Sign Up / Login / OTP / Dashboard pages with data-testids.
- [x] FastAPI routes: signup, login, verify-otp, me, logout.
- [x] Supabase wired and verified (gtsawwcohrfoloahvvcq) with migrations.
- [x] Signal-cli HTTP integration (logs OTP when transport vars absent).
- [x] Bcrypt + JWT auth, HMAC-hashed OTP, 5-min expiry, single-use.
- [x] slowapi rate-limit with X-Forwarded-For-aware key and SlowAPIMiddleware.
- [x] Docker artifacts: docker-compose.yml + Dockerfiles + nginx.conf.
- [x] README, SQL migration, design guidelines applied.
- [x] Backend tests (pytest) at `/app/backend/tests/test_mfa_flow.py`.

## Backlog (next phases)
- P1: Stand up actual `signal-cli-rest-api` container and register a sender
  number to test real delivery.
- P1: Refresh-token endpoint + server-side token revocation on logout
  (currently stateless JWT until 60 min expiry).
- P2: Account lockout after N failed OTP attempts per challenge.
- P2: Audit log table (login attempts, MFA outcomes) for security review.
- P2: Replace `prompt()`-based resend with a dedicated `/api/auth/resend-otp`
  endpoint authenticated by an in-flight challenge token.
- P2: Email fallback channel if Signal delivery fails.

## Test credentials
See `/app/memory/test_credentials.md`.

## Important environment variables
`DATABASE_URL` (Supabase Transaction Pooler), `JWT_SECRET`,
`SIGNAL_CLI_REST_URL`, `SIGNAL_SENDER_NUMBER`, `OTP_TTL_SECONDS=300`,
`OTP_LENGTH=6`, `JWT_EXPIRES_MINUTES=60`.
