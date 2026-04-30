BEGIN;

ALTER TABLE auth_refresh_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_auth_refresh_sessions ON auth_refresh_sessions
USING (
    tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
)
WITH CHECK (
    tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid
);

COMMIT;

