# Data Model Outline - Listentent v1.0

This document defines high-level entities and relationships only.

## Core Entities

- Tenant
  - Represents an organization/account boundary for SaaS isolation.
  - Owns users, uploads, jobs, listings, and reports.

- User
  - Member of a tenant with role-based access.
  - Performs uploads and views reports.

- Upload
  - Metadata record for a submitted CSV file.
  - Tracks source filename, storage reference, size, and upload state.

- Job
  - Asynchronous processing task tied to one upload.
  - Tracks lifecycle: queued, running, failed, completed.

- Listing
  - Normalized listing row derived from uploaded CSV data.
  - Associated with tenant and originating upload/job context.

- Report
  - Aggregated diagnostic output for a completed job.
  - Includes summary metrics and references to issue-level results.

## Relationship Sketch

- `Tenant 1..* User`
- `Tenant 1..* Upload`
- `Upload 1..* Job` (v1 generally one active processing job per upload)
- `Job 1..* Listing`
- `Job 1..1 Report` (v1 default)
- `Listing 1..* ListingIssue` (logical child for diagnostics)

## Multi-Tenant Constraint

All tenant-owned records include tenant identity for query scoping and authorization checks.

