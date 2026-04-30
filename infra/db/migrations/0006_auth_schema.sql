BEGIN;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_hash text,
    ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

UPDATE users
SET password_hash = 'RESET_REQUIRED'
WHERE password_hash IS NULL;

ALTER TABLE users
    ALTER COLUMN password_hash SET NOT NULL;

CREATE TABLE IF NOT EXISTS auth_refresh_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    replaced_by_session_id uuid REFERENCES auth_refresh_sessions(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_auth_refresh_sessions_active_token_hash
    ON auth_refresh_sessions(token_hash)
    WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_auth_refresh_sessions_user_id
    ON auth_refresh_sessions(user_id);

CREATE INDEX IF NOT EXISTS ix_auth_refresh_sessions_tenant_id
    ON auth_refresh_sessions(tenant_id);

CREATE INDEX IF NOT EXISTS ix_auth_refresh_sessions_expires_at
    ON auth_refresh_sessions(expires_at);

CREATE TRIGGER trg_auth_refresh_sessions_set_updated_at
BEFORE UPDATE ON auth_refresh_sessions
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

COMMIT;

