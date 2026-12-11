-- Conditional logic, multi-page forms, analytics events, auth throttling, and integrations.
ALTER TABLE questions ADD COLUMN IF NOT EXISTS page INTEGER NOT NULL DEFAULT 0;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS conditional JSONB;
CREATE INDEX IF NOT EXISTS questions_form_page_position_idx ON questions(form_id, page, position);

CREATE TABLE IF NOT EXISTS form_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS form_pages_form_position_unique ON form_pages(form_id, position);
CREATE INDEX IF NOT EXISTS form_pages_form_idx ON form_pages(form_id);

ALTER TABLE responses ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS responses_form_email_idx ON responses(form_id, lower(respondent_email));
CREATE INDEX IF NOT EXISTS answers_response_question_idx ON answers(response_id, question_id);

CREATE TABLE IF NOT EXISTS form_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  visitor_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'start', 'submit')),
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS form_events_form_created_idx ON form_events(form_id, created_at DESC);
CREATE INDEX IF NOT EXISTS form_events_form_type_idx ON form_events(form_id, event_type);
CREATE INDEX IF NOT EXISTS form_events_form_visitor_idx ON form_events(form_id, visitor_id);

CREATE TABLE IF NOT EXISTS auth_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL CHECK (action IN ('login', 'register')),
  ip_hash TEXT NOT NULL,
  email_hash TEXT,
  succeeded BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_attempts_action_ip_time_idx ON auth_attempts(action, ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS auth_attempts_action_email_time_idx ON auth_attempts(action, email_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS form_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('webhook', 'email')),
  name TEXT NOT NULL DEFAULT '',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  secret_ciphertext TEXT,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS form_integrations_form_idx ON form_integrations(form_id, created_at DESC);
CREATE INDEX IF NOT EXISTS form_integrations_type_idx ON form_integrations(type);

CREATE TABLE IF NOT EXISTS integration_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID NOT NULL REFERENCES form_integrations(id) ON DELETE CASCADE,
  response_id UUID REFERENCES responses(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL DEFAULT 'response.submitted',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  response_status INTEGER,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS integration_deliveries_integration_idx ON integration_deliveries(integration_id, created_at DESC);
CREATE INDEX IF NOT EXISTS integration_deliveries_status_idx ON integration_deliveries(status, created_at DESC);
