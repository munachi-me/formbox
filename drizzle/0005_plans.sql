CREATE TABLE IF NOT EXISTS plans (
 id text PRIMARY KEY,
 limits jsonb NOT NULL,
 features jsonb NOT NULL,
 available boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO plans (id,limits,features,available) VALUES
 ('free','{"forms":3,"publishedForms":2,"questions":15,"monthlyResponses":100,"storedResponses":500,"fileQuestions":5,"fileBytes":5242880,"storageBytes":26214400,"monthlyAiRequests":10}'::jsonb,'{"basicAnalytics":true,"csvExport":true,"advancedAnalytics":false,"removeBranding":false,"customThemes":false,"ai":true,"teams":false}'::jsonb,true),
 ('pro','{"forms":100,"publishedForms":100,"questions":100,"monthlyResponses":10000,"storedResponses":50000,"fileQuestions":20,"fileBytes":26214400,"storageBytes":1073741824,"monthlyAiRequests":200}'::jsonb,'{"basicAnalytics":true,"csvExport":true,"advancedAnalytics":false,"removeBranding":false,"customThemes":false,"ai":true,"teams":false}'::jsonb,false),
 ('business','{"forms":500,"publishedForms":500,"questions":200,"monthlyResponses":50000,"storedResponses":250000,"fileQuestions":50,"fileBytes":52428800,"storageBytes":10737418240,"monthlyAiRequests":1000}'::jsonb,'{"basicAnalytics":true,"csvExport":true,"advancedAnalytics":false,"removeBranding":false,"customThemes":false,"ai":true,"teams":false}'::jsonb,false)
ON CONFLICT (id) DO NOTHING;
ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_id text NOT NULL DEFAULT 'free';
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='users_plan_fk') THEN ALTER TABLE users ADD CONSTRAINT users_plan_fk FOREIGN KEY (plan_id) REFERENCES plans(id); END IF; END $$;
CREATE INDEX IF NOT EXISTS users_plan_idx ON users(plan_id);
CREATE INDEX IF NOT EXISTS responses_submitted_idx ON responses(submitted_at);
