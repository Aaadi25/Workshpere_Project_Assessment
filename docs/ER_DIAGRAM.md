# ER diagram (generated from the live schema)

Regenerate: `DATABASE_URL=... python3 infra/gen_er.py`. Every tenant table carries `org_id`; most foreign keys are composite `(org_id, id)` so a row can never reference another tenant's row.

```mermaid
erDiagram
  activity_events {
    int8 id PK
    uuid org_id
    uuid project_id
    uuid task_id
    uuid actor_id
    text type
    int4 task_version
    jsonb changes
    text request_id
    timestamptz created_at
  }
  ai_agent_runs {
    uuid id PK
    uuid org_id
    uuid user_id
    uuid project_id
    text goal
    text status
    text node
    jsonb plan
    text prompt_version
    uuid approved_by
    timestamptz approved_at
    text error
    timestamptz created_at
    timestamptz updated_at
  }
  ai_agent_steps {
    uuid run_id PK
    int4 step_index PK
    text tool
    jsonb args
    jsonb result
    timestamptz created_at
  }
  ai_chunks {
    int8 id PK
    uuid org_id
    text source_type
    uuid source_id
    uuid task_id
    uuid project_id
    int4 chunk_index
    text content
    text content_hash
    _float4 embedding
    text embedding_version
    text access_scope
    timestamptz retention_until
    timestamptz deleted_at
    timestamptz updated_at
  }
  ai_feedback {
    int8 id PK
    uuid org_id
    uuid ai_request_id
    uuid user_id
    int2 rating
    text correction
    timestamptz created_at
  }
  ai_requests {
    uuid id PK
    uuid org_id
    uuid user_id
    text request_id
    text kind
    text prompt_version
    text provider
    text model
    text status
    text error_code
    int4 latency_ms
    int4 tokens_in
    int4 tokens_out
    int4 sources
    timestamptz created_at
  }
  attachments {
    uuid id PK
    uuid org_id
    uuid task_id
    uuid uploader_id
    text object_key
    text filename
    text content_type
    int8 size_bytes
    timestamptz created_at
  }
  audit_logs {
    int8 id PK
    uuid org_id
    uuid actor_id
    text action
    text resource_type
    text resource_id
    text outcome
    text request_id
    text ip
    jsonb metadata
    timestamptz created_at
  }
  comments {
    uuid id PK
    uuid org_id
    uuid task_id
    uuid author_id
    text body
    timestamptz created_at
  }
  failed_jobs {
    int8 id PK
    text queue
    text job_id
    text name
    jsonb data
    text error
    int4 attempts
    timestamptz failed_at
    timestamptz replayed_at
  }
  invitations {
    uuid id PK
    uuid org_id
    text email
    org_role role
    text token_hash
    invitation_status status
    uuid invited_by
    timestamptz expires_at
    timestamptz created_at
  }
  memberships {
    uuid org_id PK
    uuid user_id PK
    org_role role
    timestamptz created_at
  }
  milestones {
    uuid id PK
    uuid org_id
    uuid project_id
    text name
    date due_date
    timestamptz completed_at
    timestamptz created_at
  }
  notifications {
    uuid id PK
    uuid org_id
    uuid user_id
    text type
    text dedupe_key
    jsonb payload
    timestamptz delivered_at
    timestamptz read_at
    timestamptz created_at
    timestamptz delivery_claimed_at
    int4 delivery_attempts
  }
  organizations {
    uuid id PK
    text name
    text slug
    timestamptz created_at
  }
  projects {
    uuid id PK
    uuid org_id
    text key
    text name
    text description
    project_status status
    uuid manager_id
    date start_date
    date due_date
    uuid created_by
    timestamptz created_at
    timestamptz updated_at
  }
  refresh_tokens {
    uuid id PK
    uuid user_id
    uuid family_id
    text token_hash
    timestamptz expires_at
    timestamptz revoked_at
    timestamptz created_at
  }
  tasks {
    uuid id PK
    uuid org_id
    uuid project_id
    uuid milestone_id
    uuid parent_task_id
    text title
    text description
    task_status status
    task_priority priority
    uuid assignee_id
    date due_date
    int4 version
    uuid created_by
    timestamptz created_at
    timestamptz updated_at
    timestamptz completed_at
  }
  team_members {
    uuid org_id
    uuid team_id PK
    uuid user_id PK
  }
  teams {
    uuid id PK
    uuid org_id
    text name
    timestamptz created_at
  }
  users {
    uuid id PK
    text email
    text name
    text password_hash
    bool is_platform_admin
    bool is_active
    timestamptz created_at
  }
  webhook_events {
    text provider PK
    text event_id PK
    timestamptz received_at
  }
  workflow_rules {
    uuid id PK
    uuid org_id
    uuid project_id
    text name
    text trigger_event
    jsonb conditions
    jsonb actions
    bool enabled
    timestamptz created_at
    uuid created_by
  }
  organizations ||--o{ activity_events : has
  users ||--o{ activity_events : has
  organizations ||--o{ ai_agent_runs : has
  projects ||--o{ ai_agent_runs : has
  users ||--o{ ai_agent_runs : has
  ai_agent_runs ||--o{ ai_agent_steps : has
  organizations ||--o{ ai_chunks : has
  ai_requests ||--o{ ai_feedback : has
  users ||--o{ ai_feedback : has
  organizations ||--o{ ai_requests : has
  users ||--o{ ai_requests : has
  tasks ||--o{ attachments : has
  users ||--o{ attachments : has
  organizations ||--o{ audit_logs : has
  users ||--o{ audit_logs : has
  tasks ||--o{ comments : has
  users ||--o{ comments : has
  organizations ||--o{ invitations : has
  users ||--o{ invitations : has
  organizations ||--o{ memberships : has
  users ||--o{ memberships : has
  projects ||--o{ milestones : has
  organizations ||--o{ notifications : has
  users ||--o{ notifications : has
  memberships ||--o{ projects : has
  organizations ||--o{ projects : has
  users ||--o{ projects : has
  users ||--o{ refresh_tokens : has
  memberships ||--o{ tasks : has
  milestones ||--o{ tasks : has
  projects ||--o{ tasks : has
  users ||--o{ tasks : has
  memberships ||--o{ team_members : has
  teams ||--o{ team_members : has
  organizations ||--o{ teams : has
  projects ||--o{ workflow_rules : has
  users ||--o{ workflow_rules : has
```
