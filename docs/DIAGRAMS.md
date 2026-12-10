# Diagrams
ER diagram: see [ER_DIAGRAM.md](ER_DIAGRAM.md) (generated from the live schema; rendered copy in `diagrams/er.svg`).

## Architecture
```mermaid
flowchart LR
  B[Browser] -->|HTTPS| C[Caddy reverse proxy]
  C --> W[Next.js web<br/>BFF: httpOnly cookies]
  C -->|webhooks, health, docs only| A
  W -->|/api/proxy: Bearer token| A[Express API<br/>business rules, authN/Z]
  A --> PG[(PostgreSQL<br/>system of record)]
  A --> R[(Redis<br/>queues, pub/sub)]
  A -->|X-Service-Token, 5s timeout| P[FastAPI analytics + AI helper<br/>stateless]
  A -. optional .-> L[OpenAI-compatible LLM<br/>or mock]
  K[BullMQ worker<br/>same image] --> PG
  K --> R
  A -->|presigned URLs| S3[(S3-compatible storage)]
  K -->|SMTP or console mock| M[Email]
```

## Data flow: update a task (capstone path)
```mermaid
sequenceDiagram
  participant U as Browser
  participant W as Next.js BFF
  participant A as Express API
  participant D as PostgreSQL
  participant R as Redis
  participant K as Worker
  U->>W: PATCH /api/proxy/orgs/:o/tasks/:t {version}
  W->>A: Authorization: Bearer (from cookie)
  A->>D: BEGIN; UPDATE tasks ... WHERE version=$v
  alt stale version
    D-->>A: 0 rows
    A-->>U: 409 VERSION_CONFLICT + current task
  else current
    A->>D: INSERT activity_event, notification ON CONFLICT DO NOTHING; COMMIT
    A->>R: after commit: enqueue notif-<id>, publish SSE event
    R-->>U: SSE task.updated (other viewers refresh)
    K->>D: lease row, send email once, mark delivered
  end
```

## AI request path (ask)
```mermaid
sequenceDiagram
  participant U as Browser
  participant A as Express API
  participant D as PostgreSQL
  participant M as Model provider
  U->>A: POST /ai/ask (SSE)
  A->>A: auth, tenant check, rate limit, token budget
  A->>D: retrieve: org + role scope + lifecycle + source-exists filters, then cosine
  A->>A: redact PII/secrets, drop injection-like records
  A->>M: prompt qa@version, records wrapped as untrusted <doc>
  M-->>A: JSON {answer, citations, confidence}
  A->>A: validate schema, keep only real citations, sanitize output
  A->>D: log metadata only (no content)
  A-->>U: meta(sources) -> tokens -> done
```

## AI agent state machine
```mermaid
stateDiagram-v2
  [*] --> plan
  plan --> validate: model proposes tool calls
  plan --> failed: provider down / bad output
  validate --> escalated: unknown tool, bad args, wrong project, no permission
  validate --> execute: read-only plan
  validate --> await_approval: contains a write step
  await_approval --> execute: human approves (approver permissions re-checked)
  await_approval --> rejected: human rejects
  execute --> completed: every step claimed once (PK run_id, step_index)
  execute --> failed: step error (audited)
```
