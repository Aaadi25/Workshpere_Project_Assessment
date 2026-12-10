# WorkSphere Architecture (living document)

## Services and boundaries
| Service | Tech | Responsibility | Owns data? |
|---|---|---|---|
| web | Next.js App Router, TS | UI only; no business rules | No |
| api | Node/Express, TS | All business rules, authN/Z, REST `/api/v1` | Yes: all business tables |
| analytics | FastAPI | Stateless analytics/report computation | No (receives payloads or reads through API) |
| worker | Node + BullMQ | Notifications, reminders, retries | No (acts on api-owned tables via same repos) |
| PostgreSQL | v16 | System of record | - |
| Redis | v7 | Queues, cache, rate-limit counters | Ephemeral only |

## Data ownership (single writer = `api`)
users, organizations, memberships, teams, team_members, invitations, projects, milestones, tasks, comments,
attachments, activity_events, audit_logs, workflow_rules, notifications, refresh_tokens -> **api**.
Analytics never stores authoritative business data; results are derived and recomputable.

## Tenancy
Every tenant table has `org_id NOT NULL`. Child tables use **composite foreign keys** `(org_id, parent_id)`
so a row can never reference a parent from another organization, even through a bug in application code.
All repository functions require `orgId` as an explicit parameter. Platform admins have NO implicit access
to tenant data (least privilege).
Not implemented yet (documented hardening): PostgreSQL Row-Level Security as a second layer.

## Query layer decision (ADR-001)
Chosen: `pg` (node-postgres) + hand-written SQL migrations + typed repository functions.
Why: we rely on features ORMs hide or fight (composite FKs, triggers, `UPDATE ... WHERE version = $n`,
`FOR UPDATE`, `ON CONFLICT DO NOTHING`). Explicit SQL makes concurrency behaviour reviewable and explainable.
Trade-off: more boilerplate, no generated types. Mitigated by Zod validation at boundaries.

## Concurrency control (ADR-002) - capstone
Optimistic locking: `tasks.version` integer. Clients send the version they read. The update statement is
`UPDATE tasks SET ..., version = version + 1 WHERE id=$1 AND org_id=$2 AND version=$3`. Zero rows => HTTP 409
`VERSION_CONFLICT` carrying the current task so the client can merge. The task update, its activity event and
its notification rows commit in ONE transaction. Activity is append-only (DB trigger blocks UPDATE/DELETE).
Notifications use `UNIQUE (user_id, dedupe_key)` with `ON CONFLICT DO NOTHING`; dedupe key includes the task
version, so a retried job can never create a duplicate.

## Auth (ADR-003)
15-min HS256 access JWT; opaque refresh token (256-bit random), only its SHA-256 stored. Rotation on every
refresh inside a transaction with `SELECT ... FOR UPDATE`. Presenting an already-rotated token = reuse
detection: the whole token family is revoked. Known limitation: access tokens are stateless, so a revoked
session's access token stays valid until it expires (max 15 min).
