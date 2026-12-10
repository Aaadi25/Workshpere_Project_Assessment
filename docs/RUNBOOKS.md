# Incident runbooks and drill evidence (A15)
Drills were run on a **local sandbox stack** (Postgres 16, Redis 7, API, worker, FastAPI). Production drills must be re-run on your own deployment; evidence files will differ.

| # | Incident | Evidence |
|---|---|---|
| 1 | [Database latency](#1-database-latency) | `evidence/drill-db-latency.txt` (live drill) |
| 2 | [Redis outage](#2-redis-outage) | `evidence/drill-redis-outage.txt` (live drill; found and fixed a real bug) |
| 3 | [Duplicate jobs](#3-duplicate-jobs) | automated tests |
| 4 | [Email failure](#4-external-email-failure) | automated tests |
| 5 | [Stale task updates](#5-stale-task-updates) | automated tests + e2e |
| 6 | [Cross-tenant access](#6-attempted-cross-tenant-access) | automated tests |
| 7 | [AI incidents](#7-ai-incidents) | automated tests |

Common tooling: every response carries `x-request-id`; logs are JSON (pino) with `requestId`; `/metrics`; audit log table; alert rules in `infra/alerts.yml`.

## 1. Database latency
- **Detect:** `ApiErrorRateHigh`, p95 latency in `http_request_duration_seconds`; slow `pg_stat_activity` / blocked locks.
- **Drill:** held `ACCESS EXCLUSIVE` on `tasks` for 5s. Task list took 4.0s (normally 6ms) then recovered; `/health` and `/ready` stayed 200 (they do not touch `tasks`).
- **Root cause class:** lock contention / long transactions. The pool enforces `statement_timeout=10s` and `idle_in_transaction_session_timeout=15s`, so stuck queries fail safely with a request id instead of piling up.
- **Contain/recover:** find blockers (`SELECT * FROM pg_stat_activity WHERE wait_event_type='Lock'`), cancel the offender (`pg_cancel_backend`), keep migrations additive/short.
- **Gap noted:** readiness does not detect slow DB; rely on latency alerts.

## 2. Redis outage
- **Detect:** worker logs `ECONNREFUSED`, queue depth, undelivered notifications (`notifications_undelivered_idx`).
- **Drill:** stopped Redis with data loss (`shutdown nosave`), created a task assigned to a member, restarted Redis. Task creation returned **201 in 0.01s** (producer uses `enableOfflineQueue:false` + 1.5s timeout), notification persisted undelivered, and after recovery it was delivered exactly once in 58s.
- **Real bug found by the drill (RCA):** first run FAILED. *Impact:* after Redis lost its data, the recurring sweeper schedule (stored in Redis) was gone and was only created at worker start, so lost enqueues were never recovered. *Root cause:* schedulers created once at startup. *Fix:* the worker re-asserts schedulers every minute (idempotent upsert), with a guard against piling up while Redis is down. *Regression test:* `jobs.test.ts` "re-creates the sweeper schedule after Redis lost it". *Prevention:* production Redis uses `appendonly yes`; alert on undelivered notifications age.
- **Recover:** start Redis; sweeper re-enqueues undelivered rows; failed jobs are in `failed_jobs` and can be replayed via the admin endpoint.

## 3. Duplicate jobs
- **Detect:** duplicate emails reported; `delivery_attempts` > 1 with several `delivered_at` writes.
- **Controls:** deterministic jobId `notif-<id>`; `UNIQUE (user_id, dedupe_key)`; lease column (`delivery_claimed_at`, 120s) so concurrent workers cannot both send; failed send releases the lease.
- **Tests:** "5 concurrent workers: exactly one email (lease)", "replaying the same notification creates exactly one row", "creates one reminder per task per day, never duplicates".

## 4. External email failure
- **Detect:** `failed_jobs` growth, worker `deliver failed` logs, email provider errors.
- **Behaviour:** 5 attempts with exponential backoff; only the final failure is recorded in the dead-letter ledger; lease released between attempts; the task workflow is never blocked.
- **Recover:** fix SMTP, then `POST /admin/failed-jobs/:id/replay` (admin UI "Replay"). Test: "retries, records the final failure, then replay delivers it after the outage ends".
- **Note:** without `SMTP_URL` the mailer is a labelled console MOCK.

## 5. Stale task updates
- **Detect:** `task_version_conflicts_total`; users reporting conflicts.
- **Behaviour:** 409 `VERSION_CONFLICT` with the current task; UI shows compare dialog; nothing is silently overwritten; activity history append-only.
- **Tests:** concurrency suite + e2e two-session test. See capstone write-up in `TEST_STRATEGY.md`.

## 6. Attempted cross-tenant access
- **Detect:** audit log `tenant.access` with outcome `denied`; spike in 404s per user.
- **Behaviour:** other organization's resources return 404 (no existence leak), denial is audited with request id; composite FKs make cross-tenant references impossible at the DB level; platform admins have no tenant data access; AI retrieval/tools apply the same boundary.
- **Tests:** `tenancy-rbac.test.ts`, AI retrieval isolation test, agent cross-tenant project test.
- **Respond:** review audit log for the actor, disable the user (`PATCH /admin/users/:id/active`), rotate tokens if compromised (refresh family revocation).

## 7. AI incidents
- **AI provider outage / degraded:** alert `AiErrorRateHigh`/`AiFallbackInUse`. Behaviour: safe 503 `AI_UNAVAILABLE`, UI says to continue normally, optional fallback provider. Contain: `AI_ENABLED=false`. Tests: outage, fallback, flag.
- **Unsafe tool proposal / prompt injection:** alert `AiUnsafeToolBlocked`; audit `ai.agent.blocked` (denied). Run ends `escalated`, nothing executed. Contain: disable AI or pin previous prompt; review the record that carried the injection (`flaggedSources`).
- **Prompt regression:** CI gate `ai:eval` blocks release below thresholds; rollback by pinning `AI_PROMPT_*_VERSION`.
- **Cost spike:** `AiBudgetExhausted`; per-org budget blocks AI (429 `AI_BUDGET_EXCEEDED`) while core features continue; per-user rate limit.
- **Verify consistency after any AI incident:** `SELECT status, count(*) FROM ai_agent_runs GROUP BY 1;` approvals are in `audit_logs`; no task is created without an `ai_agent_steps` row and `ai.agent.approved` audit event.
- **Template for the written incident report:** timeline, detection signal, impact, root cause, containment, recovery, verification, preventive tests (see section 2 for a worked example).
