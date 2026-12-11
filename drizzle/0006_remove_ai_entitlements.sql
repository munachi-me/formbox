UPDATE plans
SET limits = limits - 'monthlyAiRequests',
    features = features - 'ai',
    updated_at = now()
WHERE limits ? 'monthlyAiRequests' OR features ? 'ai';
