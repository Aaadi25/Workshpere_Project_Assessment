# Git workflow (A10)
- `main` is always deployable and **protected**: PR required, ≥1 approval, CODEOWNERS review, required checks (api, web, analytics, e2e, secret-scan, docker-build), linear history, no force-push.
- Branches: `feat/<area>-<short>`, `fix/…`, `chore/…`, `docs/…`. Short-lived, rebased on `main`.
- Commits: Conventional Commits (`feat(tasks): reject stale version with 409`). Small, one concern each.
- Merge strategy: squash-merge; the PR description is the changelog entry.
- Releases: tag `vX.Y.Z` on `main`; images are tagged with the commit SHA (immutable) and `latest`.
- Rollback: run the **Deploy** workflow with `environment=production` and a previous `image_tag`; DB migrations are additive so the previous image keeps working (see docs/RUNBOOKS.md → bad deploy).
- Secrets: only in GitHub Environments / server `.env.prod`; gitleaks runs on every PR.
- Collaboration evidence to produce yourself (cannot be generated here): ≥3 real PRs with review comments, resolved conflict example, protected-branch screenshot.
