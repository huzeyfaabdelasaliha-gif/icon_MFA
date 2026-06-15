import sys
from pathlib import Path

# Make /backend importable as top-level modules (server, database, models, ...)
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from server import app  # noqa: E402  (Vercel reads this symbol)
