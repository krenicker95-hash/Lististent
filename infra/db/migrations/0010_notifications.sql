BEGIN;

CREATE TABLE IF NOT EXISTS user_notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type text NOT NULL,
    sent_at timestamptz NOT NULL DEFAULT now(),
    dedupe_key text NOT NULL,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT user_notifications_type_check CHECK (notification_type IN ('welcome', 'audit_complete', 'reengagement')),
    CONSTRAINT user_notifications_dedupe_unique UNIQUE (dedupe_key)
);

CREATE INDEX IF NOT EXISTS ix_user_notifications_user_id ON user_notifications(user_id);
CREATE INDEX IF NOT EXISTS ix_user_notifications_tenant_id ON user_notifications(tenant_id);

COMMIT;

