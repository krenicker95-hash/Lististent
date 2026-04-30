# Listentent v1.0

Listentent is a cloud-based SaaS application that analyzes eBay listing data from CSV uploads and generates diagnostic reports. This repository is currently a context setup workspace for v1.0 planning and alignment.

## Stack Defaults (Locked for Context)

- Frontend: React + TypeScript
- Backend: Node.js + TypeScript
- Database: PostgreSQL
- API Style: REST (`/api/v1`)

## Repository Layout

- `apps/web` - frontend application workspace
- `apps/api` - backend API workspace
- `apps/worker` - background processing workspace
- `packages/shared` - shared types and API contracts
- `infra` - local/dev infrastructure (containers, orchestration, ops docs)
- `docs` - product and technical context documents

## Local Run Expectations (Context Phase)

This phase does not include implementation code. The repository currently provides:

- architecture and product context
- API and data model outlines
- environment variable templates for web, API, and worker services

Implementation, migrations, and feature logic begin in the next phase.

## Cross-Project Standards

- Node.js version: `22.x`
- Package manager: `pnpm@9.x`
- TypeScript: strict mode for all TypeScript packages
- Naming:
  - files: `kebab-case` (except framework-specific conventions)
  - variables/functions: `camelCase`
  - types/classes: `PascalCase`
  - environment variables: `UPPER_SNAKE_CASE`
- Formatting and lint:
  - formatter: Prettier (default project profile)
  - linter: ESLint with TypeScript support
- Branch conventions:
  - feature branches: `feature/<short-description>`
  - fix branches: `fix/<short-description>`
  - chore branches: `chore/<short-description>`
- PR conventions:
  - include summary, scope, testing notes, and migration impact
  - avoid unrelated changes in a single PR

## Related Documentation

- Product context: `docs/product-context.md`
- Architecture: `docs/architecture.md`
- API outline: `docs/api-outline.md`
- Data model outline: `docs/data-model-outline.md`

## CI/CD

GitHub Actions workflows:

- PR CI: `.github/workflows/ci-pr.yml`
  - triggers on pull requests to `main`
  - runs lint + tests for both `apps/api` and `apps/web`
- Deploy Main: `.github/workflows/deploy-main.yml`
  - triggers on pushes to `main`
  - builds and pushes Docker images for API and web

Required repository secrets:

- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`
- `DOCKERHUB_ORG` (optional; falls back to `DOCKERHUB_USERNAME`)

Docker image names and tags:

- `${NAMESPACE}/listentent-api:latest`
- `${NAMESPACE}/listentent-api:sha-<shortsha>`
- `${NAMESPACE}/listentent-web:latest`
- `${NAMESPACE}/listentent-web:sha-<shortsha>`

Manual validation commands:

- `pnpm --dir apps/api lint && pnpm --dir apps/api test`
- `pnpm --dir apps/web lint && pnpm --dir apps/web test`
- `docker compose config`

## Runtime Health

Health endpoints:

- `GET /health` (liveness)
- `GET /health/ready` (readiness with dependency checks)

Readiness response contract:

- `{ status, service, checks: { db, config }, timestamp }`
- `status=ok` returns `200`
- `status=degraded` returns `503`

Expected healthy runtime state:

- `postgres` container is `healthy`
- `api` container is `healthy` and `/health/ready` returns `status: "ok"`
- `web` container is `healthy` and reachable on port `5173`

First-response diagnostics:

- PowerShell: `./scripts/runtime-health.ps1`
- Manual:
  - `docker compose ps`
  - `docker compose logs --tail=100 api web postgres`
  - `curl http://localhost:4000/health`
  - `curl http://localhost:4000/health/ready`

Common failure signatures:

- DB connection failures on API startup:
  - check `DATABASE_URL`, postgres health, network resolution of `postgres` hostname
- Readiness degraded (`checks.db.ok=false`):
  - inspect api logs and postgres logs
- Web not healthy:
  - verify image build and Nginx startup logs

Production secret checklist:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_BASIC`
- `STRIPE_PRICE_PRO`
- `EMAIL_FROM`
