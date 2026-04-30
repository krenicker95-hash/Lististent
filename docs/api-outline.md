# API Outline - Listentent v1.0

Base path: `/api/v1`

This document defines endpoint inventory only (no implementation details).

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

## Uploads

- `POST /uploads` - create upload session or signed upload target
- `GET /uploads/:uploadId` - fetch upload metadata/status

## Processing Jobs

- `POST /jobs` - start diagnostic processing for an uploaded CSV
- `GET /jobs/:jobId` - processing status and progress
- `GET /jobs/:jobId/errors` - job-level processing errors

## Reports

- `GET /reports/:reportId` - report summary and breakdown
- `GET /reports/:reportId/export` - report export (format-controlled)
- `GET /reports/:reportId/listings` - report-linked listing issue view

## Listings / Diagnostics

- `GET /listings/:listingId/issues` - issue details for one listing
- `GET /diagnostics/rules` - active diagnostic rule catalog for transparency

## Tenancy and Account

- `GET /tenants/current`
- `PATCH /tenants/current`
- `GET /users`
- `PATCH /users/:userId`

