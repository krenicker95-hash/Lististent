BEGIN;

CREATE TABLE IF NOT EXISTS tenants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email text NOT NULL,
    display_name text,
    role text NOT NULL DEFAULT 'member',
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_tenant_email_unique UNIQUE (tenant_id, email),
    CONSTRAINT users_role_check CHECK (role IN ('owner', 'admin', 'member', 'viewer'))
);

CREATE TABLE IF NOT EXISTS uploads (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    uploaded_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    source_filename text NOT NULL,
    storage_key text NOT NULL,
    file_size_bytes bigint,
    status text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uploads_tenant_storage_key_unique UNIQUE (tenant_id, storage_key),
    CONSTRAINT uploads_status_check CHECK (status IN ('pending', 'uploaded', 'failed'))
);

CREATE TABLE IF NOT EXISTS jobs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    upload_id uuid NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'queued',
    started_at timestamptz,
    completed_at timestamptz,
    failed_at timestamptz,
    error_message text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT jobs_status_check CHECK (status IN ('queued', 'running', 'failed', 'completed', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS listings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    upload_id uuid NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
    source_row_number integer,
    ebay_listing_id text,
    title text,
    sku text,
    category text,
    condition text,
    price numeric(12,2),
    shipping_cost numeric(12,2),
    currency_code text,
    raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    summary jsonb NOT NULL DEFAULT '{}'::jsonb,
    generated_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listing_issues (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    issue_code text NOT NULL,
    severity text NOT NULL,
    message text NOT NULL,
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT listing_issues_severity_check CHECK (severity IN ('info', 'warning', 'error', 'critical'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_reports_job_id ON reports(job_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_jobs_one_active_per_upload
    ON jobs(upload_id)
    WHERE status IN ('queued', 'running');

CREATE INDEX IF NOT EXISTS ix_users_tenant_id ON users(tenant_id);
CREATE INDEX IF NOT EXISTS ix_uploads_tenant_id ON uploads(tenant_id);
CREATE INDEX IF NOT EXISTS ix_uploads_status_created_at ON uploads(status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_jobs_tenant_id ON jobs(tenant_id);
CREATE INDEX IF NOT EXISTS ix_jobs_status_created_at ON jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_jobs_upload_id ON jobs(upload_id);
CREATE INDEX IF NOT EXISTS ix_listings_tenant_id ON listings(tenant_id);
CREATE INDEX IF NOT EXISTS ix_listings_job_id ON listings(job_id);
CREATE INDEX IF NOT EXISTS ix_reports_tenant_id ON reports(tenant_id);
CREATE INDEX IF NOT EXISTS ix_reports_job_id ON reports(job_id);
CREATE INDEX IF NOT EXISTS ix_listing_issues_tenant_id ON listing_issues(tenant_id);
CREATE INDEX IF NOT EXISTS ix_listing_issues_listing_id ON listing_issues(listing_id);
CREATE INDEX IF NOT EXISTS ix_listing_issues_severity ON listing_issues(severity);

COMMIT;

