# Deployment, backup and monitoring (A14)
Status: files are written but **not executed here** (no Docker/cloud in the sandbox). Run these on your own server and keep the output as evidence.

1. **Server:** Ubuntu VPS, follow `infra/harden-server.md` (non-root user, SSH keys only, firewall 22/80/443, unattended upgrades).
2. **Secrets:** copy `.env.prod.example` to `.env.prod`, fill real values (JWT secrets, DB password, SMTP_URL, optional AI_* keys). Never commit it.
3. **Images:** CI (`.github/workflows/publish.yml`) builds and pushes api/web/analytics images to GHCR; or `docker compose -f docker-compose.prod.yml build` on the server.
4. **Start:** `docker compose -f docker-compose.prod.yml --env-file .env.prod up -d`; run migrations `docker compose exec api npm run migrate`; verify `curl https://<domain>/health` and `/ready`.
5. **HTTPS:** `infra/Caddyfile` (set your domain; Caddy issues certificates automatically).
6. **CD:** `.github/workflows/deploy.yml` (SSH deploy, health check, rollback to previous image tag on failure). Needs repo secrets `SSH_HOST`, `SSH_USER`, `SSH_KEY`.
7. **Backups:** cron `infra/backup.sh` daily (pg_dump, compressed, retention); prove it with `infra/restore-verify.sh` (restores into a scratch DB and checks row counts). Save the output as `docs/evidence/restore-verify.txt`.
8. **Monitoring:** Prometheus scrapes `api:4000/metrics`; load `infra/alerts.yml`; logs are JSON on stdout (`docker compose logs`).
9. **Rollback:** redeploy the previous image tag; migrations are additive. Pin `AI_PROMPT_*_VERSION` or set `AI_ENABLED=false` to roll back AI behaviour.
10. **Resource limits:** `mem_limit`/`cpus` set per service in compose.
