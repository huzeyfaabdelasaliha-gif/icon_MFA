import os
import logging
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

logger = logging.getLogger(__name__)

DATABASE_URL = (os.environ.get("DATABASE_URL") or "").strip()
LOCAL_SQLITE_PATH = os.environ.get("LOCAL_SQLITE_PATH", str(ROOT_DIR / "mfa_poc.db"))
# Detect serverless (Vercel sets VERCEL=1). On serverless we keep the pool tiny
# because every cold-start opens its own pool and Supabase pooler has limits.
IS_SERVERLESS = bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))

if DATABASE_URL:
    ASYNC_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)
    engine = create_async_engine(
        ASYNC_URL,
        pool_size=1 if IS_SERVERLESS else 10,
        max_overflow=0 if IS_SERVERLESS else 5,
        pool_timeout=30,
        pool_recycle=300 if IS_SERVERLESS else 1800,
        pool_pre_ping=IS_SERVERLESS,
        echo=False,
        connect_args={"statement_cache_size": 0, "command_timeout": 30},
    )
    USING_SQLITE = False
    logger.info("Database: Supabase Postgres (asyncpg, serverless=%s)", IS_SERVERLESS)
else:
    ASYNC_URL = f"sqlite+aiosqlite:///{LOCAL_SQLITE_PATH}"
    engine = create_async_engine(ASYNC_URL, echo=False, future=True)
    USING_SQLITE = True
    logger.warning(
        "DATABASE_URL not set — falling back to local SQLite at %s. "
        "Set DATABASE_URL to your Supabase Transaction Pooler URI for production.",
        LOCAL_SQLITE_PATH,
    )

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db_if_sqlite():
    
    if not USING_SQLITE:
        return
    from models import User, OtpChallenge  # noqa: F401
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("SQLite tables ensured.")
