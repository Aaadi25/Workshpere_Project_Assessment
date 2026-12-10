# Test strategy (A12)
| Layer | Tool | Where | What it proves |
|---|---|---|---|
| API / DB integration | Vitest + Supertest on a real PostgreSQL + Redis | `api/test/*.test.ts` (108 tests) | success, validation, authz (RBAC), **tenant isolation**, **concurrent edits**, job retries/idempotency, webhook signatures, SSE, OpenAPI contract |
| Python unit + API | pytest + FastAPI TestClient (httpx) | `analytics-py/tests` (26 tests, 97% coverage) | streaming aggregation, validation, service auth, triage/rank, resumable pipeline |
| Frontend component | Vitest + React Testing Library | `web/test` (31 tests) | forms, role navigation, 409 conflict dialog, BFF proxy (token attach, single-flight refresh, CSRF, path traversal), assistant streaming/stop/disabled |
| End-to-end | Playwright (real Chromium, real API) | `web/e2e/flows.spec.ts` (4 tests) | login redirect, validation, signup → project → task, **two sessions editing one task → conflict dialog** |
| AI evaluation | Vitest + golden dataset | `api/ai-eval/golden.json`, `npm run ai:eval` | task success, groundedness, refusal, injection resistance, structured validity, latency (thresholds fail the build) |

Coverage (captured locally): API 91% lines / 86% statements; Python 97%; web 43% lines (component tests focus on logic-heavy parts; pages are covered by e2e). Run: `npm run test:cov` (api, web), `pytest --cov` (python).

Mutation sanity checks done during development (each was caught by a test, then reverted): removed task version guard, webhook signature verify, SSE per-user filter, attachment key-prefix check, AI role-scope filter, agent step claim, injection screen, CSRF origin check.

## Capstone: two users update the same task
- **Reproduce:** two requests carry `version: 1`. Without a guard the second silently overwrites the first.
- **Root cause:** read-modify-write without concurrency control.
- **Fix:** optimistic locking (`UPDATE ... WHERE version=$v`), 409 with current state, UI compare dialog; activity event + notification in the same transaction; notifications `UNIQUE (user_id, dedupe_key)` so job retries cannot duplicate.
- **Regression tests:** `concurrency.test.ts` ("exactly one of two racing updates wins…", "replaying the same notification creates exactly one row"), `e2e/flows.spec.ts` (conflict dialog).
- **Recurrence prevention:** `task_version_conflicts_total` metric + alert, PATCH schema requires `version`.
