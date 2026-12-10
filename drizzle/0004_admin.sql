ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;
ALTER TABLE forms ADD COLUMN IF NOT EXISTS cover_size INTEGER;
CREATE TABLE IF NOT EXISTS audit_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), event_type TEXT NOT NULL, actor_type TEXT NOT NULL,
 actor_id TEXT, target_type TEXT NOT NULL, target_id TEXT, result TEXT NOT NULL DEFAULT 'success',
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_events_created_idx ON audit_events(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_target_idx ON audit_events(target_type,target_id);
CREATE TABLE IF NOT EXISTS admin_login_attempts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), ip_hash TEXT NOT NULL, succeeded BOOLEAN NOT NULL DEFAULT false,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_attempt_ip_time_idx ON admin_login_attempts(ip_hash,created_at);
CREATE TABLE IF NOT EXISTS managed_templates (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 category TEXT NOT NULL DEFAULT 'General', status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
 questions JSONB NOT NULL DEFAULT '[]'::jsonb, cover_key TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS managed_templates_status_idx ON managed_templates(status);
CREATE TABLE IF NOT EXISTS platform_settings (
 key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO platform_settings(key,value) VALUES
 ('registration_open','true'::jsonb),('maintenance_mode','false'::jsonb),
 ('platform_name','"FormBox"'::jsonb),('platform_description','"Create. Share. Collect. Understand."'::jsonb),
 ('max_cover_bytes','4194304'::jsonb)
ON CONFLICT(key) DO NOTHING;
