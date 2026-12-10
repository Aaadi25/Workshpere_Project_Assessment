# WorkSphere
Multi-tenant project-management SaaS (assessment). Next.js (web/), Express+pg+zod (api/), FastAPI (analytics-py/), BullMQ worker, Postgres, Redis. Quick start for Windows: **RUN.md**.

## Status (A01-A15 + AI extension)
| # | Area | State |
|---|---|---|
| A01 | Frontend (Next.js, TanStack Query, a11y, BFF cookies) | Done, 31 unit + 4 e2e tests |
| A02 | Schema, migrations, indexes, ER | Done (`docs/ER_DIAGRAM.md`, `docs/evidence/explain-indexes.txt`) |
| A03 | Auth, tokens, RBAC, tenant isolation | Done |
| A04 | Security (validation, headers, rate limits, audit) + AI security | Done |
| A05 | Reliability (idempotent jobs, retries, dead letters) | Done |
| A06 | Notifications, SSE, webhooks | Done |
| A07 | Workflows / concurrency (optimistic locking) + AI agent | Done |
| A08 | Integrations (S3 presign, email, webhooks) + tools/MCP adapter | Done (mocks listed below) |
| A09 | Python analytics + AI pipeline/triage | Done, 26 tests |
| A10 | Containerization | Files written, **not built here** |
| A11 | Git workflow, CI | Files written, **not run here** |
| A12 | Testing, coverage, AI eval | API 108 tests (91% lines), Python 97%, web 43% lines |
| A13 | API docs | `api/openapi.yaml`, `docs/openapi-analytics.json`, Postman collection |
| A14 | Deployment, backups, monitoring | Written (`docs/DEPLOYMENT.md`), **not executed** |
| A15 | Incident response | 2 live drills + 4 test-backed (`docs/RUNBOOKS.md`) |

Docs: `docs/AI.md`, `docs/DIAGRAMS.md`, `docs/TEST_STRATEGY.md`, `docs/RUNBOOKS.md`, `docs/DEPLOYMENT.md`, `docs/GIT_WORKFLOW.md`, screenshots in `docs/demo/`.

## Run / test
```
cp .env.example .env            # fill secrets
cd api && npm i && npm run migrate && npm run seed && npm run dev     # + npm run worker
cd web && npm i && npm run dev
cd analytics-py && python -m venv ../venv && pip install -e .[dev] && uvicorn worksphere_analytics.service.main:app
npm test (api, web) · pytest (analytics-py) · npm run ai:eval (api) · npx playwright test (web)
```
Or `docker compose up --build` (untested here). Demo login after seed is printed by the seed script.

## Known limitations
- Email: console MOCK unless `SMTP_URL` is set. S3 verified only via presign/stub, not a real bucket.
- Access tokens stay valid up to 15 min after logout; refresh tokens are revoked.
- Offset pagination; in-memory rate limiting and single-flight refresh (single instance only).
- No Postgres RLS (isolation by org_id filters + composite FKs). No payments.
- AI: mock model only in CI; real-provider path tested against a local stub, never a hosted model. `real[]` embeddings (no pgvector), TypeScript state machine (no LangGraph), MCP-compatible adapter (not a full MCP server). See `docs/AI.md`.
- Docker, CI, deploy, backups, HTTPS and monitoring files were not executed in the sandbox; no live URL, GitHub history/PRs/branch protection, CI run evidence or demo video.
- `next` bundles a PostCSS advisory (build-time only).
