# Architecture - Listentent v1.0

## System Boundaries

- Frontend (`apps/web`): user-facing SaaS UI for auth, upload flow, job status, and report viewing
- API (`apps/api`): REST interface, auth/session handling, upload orchestration, report retrieval
- Worker (`apps/worker`): asynchronous CSV parsing and diagnostic processing jobs
- Database (`PostgreSQL`): relational storage for tenants, users, uploads, jobs, listings, reports
- Object storage (external service): raw CSV file storage

## Service Responsibilities

- Web:
  - authenticate users
  - submit uploads and job requests
  - poll/read job status
  - render report summaries and issue drilldowns
- API:
  - enforce auth and tenant scoping
  - validate input contracts
  - register uploads/jobs
  - expose report and listing issue resources
- Worker:
  - read CSV payloads
  - normalize records
  - execute diagnostic rules
  - persist outcomes and status updates

## High-Level Data Flow

1. User authenticates in web app.
2. User uploads CSV through API-managed upload flow.
3. API records upload metadata and creates a processing job.
4. Worker consumes job, parses CSV, computes diagnostics, and stores results.
5. API exposes job status and report endpoints.
6. Web presents report summaries and issue-level details.

## Versioning and Contracts

- REST API base path: `/api/v1`
- Shared API/data contract types are housed in `packages/shared`.
- Breaking contract changes require versioned rollout or backward compatibility strategy.

