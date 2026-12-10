-- FormBox initial schema (PostgreSQL)
-- Idempotent: safe to run repeatedly.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  settings JSONB NOT NULL DEFAULT '{"submitButtonText":"Submit","confirmationMessage":"Thank you! Your response has been recorded.","collectEmail":false,"allowMultipleSubmissions":true,"closed":false,"responseLimit":null}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS forms_owner_idx ON forms(owner_id);
CREATE INDEX IF NOT EXISTS forms_status_idx ON forms(status);

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('short_text','long_text','single_choice','multiple_choice','dropdown','email','number','phone','date','rating','linear_scale','yes_no')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  required BOOLEAN NOT NULL DEFAULT false,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS questions_form_idx ON questions(form_id);
CREATE INDEX IF NOT EXISTS questions_form_position_idx ON questions(form_id, position);

CREATE TABLE IF NOT EXISTS responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  respondent_email TEXT,
  ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS responses_form_idx ON responses(form_id);
CREATE INDEX IF NOT EXISTS responses_form_submitted_idx ON responses(form_id, submitted_at);

CREATE TABLE IF NOT EXISTS answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE SET NULL,
  question_snapshot JSONB NOT NULL,
  answer_value JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS answers_response_idx ON answers(response_id);
CREATE INDEX IF NOT EXISTS answers_question_idx ON answers(question_id);
