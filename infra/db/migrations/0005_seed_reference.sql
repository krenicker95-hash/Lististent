BEGIN;

-- Optional local seed/reference data for schema validation only.
-- Do not use these placeholders in production.

-- Example tenant and user seed shape:
-- INSERT INTO tenants (id, name, slug)
-- VALUES ('11111111-1111-1111-1111-111111111111', 'Demo Tenant', 'demo-tenant');
--
-- INSERT INTO users (tenant_id, email, display_name, role)
-- VALUES
-- ('11111111-1111-1111-1111-111111111111', 'owner@demo.local', 'Demo Owner', 'owner');

COMMIT;

