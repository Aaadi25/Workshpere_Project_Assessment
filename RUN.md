# WorkSphere: chalane ke steps (Windows)

Zaroori: Node 22, Python 3.11, Docker Desktop (sirf Postgres/Redis ke liye).

1. Root folder mein: `copy .env.example .env`, phir `.env` mein 3 CHANGE_ME badlo:
   `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET` (32+ chars), `ANALYTICS_SERVICE_TOKEN` (16+ chars).
   `DATABASE_URL` mein bhi wahi password daalo.
2. `docker compose up -d postgres redis`
3. API: `cd api` → `npm install` → `npm run migrate` → `npm start` (terminal 1)
4. Worker: `cd api` → `npm run worker` (terminal 2)
5. Analytics: root `venv` activate karo → `cd analytics-py` → `pip install -r requirements.txt` →
   `set ANALYTICS_SERVICE_TOKEN=<wahi token>` → `uvicorn service.main:app --port 8000` (terminal 3)
6. Web: `cd web` → `copy .env.example .env.local` → `npm install` → `npm run dev` (terminal 4)
7. Browser: http://localhost:3000 → Sign up. Demo data chahiye to (API chalte hue) `cd api && npm run seed`.

Sab kuch Docker mein ek saath: `docker compose --profile app up -d --build` (ye images mere sandbox mein build nahi hue, isliye untested).
Tests: `cd api && npm test`, `cd web && npm test`, `cd analytics-py && pytest`.

Known limitations: SMTP_URL khali ho to email sirf console mein print hota hai (mock). S3 khali ho to attachments band.
Payments shamil nahi hain. Production deploy aur CI aapko apne GitHub/server par karna hoga (`.github/`, `docker-compose.prod.yml`).

## AI feature
MCP-style tools: `POST /api/v1/orgs/<orgId>/ai/mcp` (tools/list, tools/call; sirf read tools).
Default mein offline mock model chalta hai (kisi API key ki zaroorat nahi). Browser mein sidebar > "AI assistant".
API start hone ke baad owner login karke ek baar `POST /api/v1/orgs/<orgId>/ai/reindex` chalao (ya assistant page par sawal puchne se pehle koi task banao; naye tasks apne aap index hote hain).
Band karne ke liye `.env` mein `AI_ENABLED=false`. Asli model ke liye `AI_PROVIDER=openai`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_EMBED_MODEL`.
Python service ke liye `analytics-py` mein `pip install -r requirements.txt` ke baad uvicorn chalao (triage suggestions yahin se aate hain).
