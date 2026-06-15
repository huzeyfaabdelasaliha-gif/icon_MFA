# Deploying this PoC to Vercel (full-stack: React + FastAPI)

This deploys both the React frontend and the FastAPI backend to a single
Vercel project. The backend runs as a Vercel Python serverless function
at `/api/*`.

> Caveat: serverless cold starts may add ~500–1500 ms on the first request,
> and the free plan caps execution at 10 s (Pro: 60 s). Fine for this PoC.

## 1. Push the repo to GitHub
Use the **Save to GitHub** button in this interface.

## 2. Import on Vercel
- vercel.com → **Add New → Project** → pick your repo
- Framework preset: **Other** (we provide `vercel.json`)
- Root directory: **`/`** (leave default)

## 3. Set environment variables (Vercel → Project → Settings → Environment Variables)

| Key | Value | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres` | Use the **Transaction Pooler** URI (port 6543). URL-encode `$ % @` in the password. |
| `JWT_SECRET` | a long random string | Same value for prod & preview. |
| `JWT_ALGORITHM` | `HS256` | optional |
| `JWT_EXPIRES_MINUTES` | `60` | optional |
| `OTP_TTL_SECONDS` | `300` | optional |
| `OTP_LENGTH` | `6` | optional |
| `SIGNAL_CLI_REST_URL` | `https://<your-ngrok>.ngrok-free.dev` | must stay reachable |
| `SIGNAL_SENDER_NUMBER` | `+393273227836` | the number registered with signal-cli |
| `SIGNAL_TIMEOUT_SECONDS` | `10` | optional |
| `CORS_ORIGINS` | `*` | optional (frontend + backend are same-origin on Vercel) |
| `REACT_APP_BACKEND_URL` | leave **empty** (or `""`) | build-time var; same-origin so no host needed |

Apply each variable to **Production, Preview and Development**.

## 4. Deploy
Click **Deploy**. After the build finishes you'll get a URL like
`https://signal-mfa.vercel.app`.

Smoke-check:
```
curl https://signal-mfa.vercel.app/api/health
# -> {"status":"ok"}
```

Then open the URL in a browser → sign up → enter the OTP that arrives on
Signal → land on the CJ "ah shit here we go again" page.

## 5. What still has to run outside Vercel
- `signal-cli-rest-api` on your machine (or a VPS) — keep ngrok up. When
  the ngrok URL changes, update `SIGNAL_CLI_REST_URL` in Vercel and redeploy
  (or use the "Redeploy" button after editing env vars).
- Supabase database — already managed.

## Trade-offs you accept by going Vercel-only
1. **Cold starts** add latency to the first call after ~5 minutes of idle.
2. **Per-invocation rate limit** (slowapi) is in-memory, so limits are per
   function instance, not global. Good enough for a demo.
3. **DB connections** open at every cold start; the pool is forced to size 1
   when `VERCEL=1` is set (auto on Vercel). Supabase Transaction Pooler
   handles this fine for low traffic.
4. **Long Signal calls** (>10 s on free / >60 s on pro) will be killed by
   Vercel. Our OTP send timeout is 10 s, so on Free plan tighten
   `SIGNAL_TIMEOUT_SECONDS` to `8` to leave headroom.

## Quick rollback
If something breaks, in Vercel → Deployments → click the previous green
deployment → **Promote to Production**.
