# 1. Configure backend env (Supabase + Signal sender number)
#    Edit backend/.env:
#      DATABASE_URL = Supabase Transaction Pooler URI (port 6543)
#      SIGNAL_SENDER_NUMBER = +1XXXXXXXXXX  (your registered Signal number)
#      JWT_SECRET = long random string

# 2. Apply Supabase migrations
#    Open Supabase Dashboard -> SQL Editor -> paste backend/migrations/001_init.sql -> Run

# 3. Boot everything
docker compose up --build

# 4. run 
