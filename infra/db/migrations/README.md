# Listentent PostgreSQL Migrations

This directory contains ordered, versioned SQL initialization scripts for the Listentent schema.

## Execution Order

Run files in lexical order:

1. `0001_extensions.sql`
2. `0002_core_tables.sql`
3. `0003_triggers.sql`
4. `0004_row_level_security.sql`
5. `0005_seed_reference.sql`
6. `0006_auth_schema.sql`
7. `0007_auth_rls.sql`
8. `0008_billing_schema.sql`
9. `0009_billing_rls.sql`
10. `0010_notifications.sql`

## Transaction Expectations

- Each migration is wrapped in `BEGIN; ... COMMIT;`.
- Run migrations one file at a time in order.
- If one migration fails, fix the issue and re-run from the failed file.

## RLS Session Requirement

Tenant-scoped tables use RLS policies based on:

- `current_setting('app.tenant_id', true)`

For RLS validation in a session:

```sql
SET app.tenant_id = '11111111-1111-1111-1111-111111111111';
```

Without `app.tenant_id`, tenant-scoped row access is denied by policy.
