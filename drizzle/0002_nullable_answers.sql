-- Optional questions may be unanswered. Store SQL NULL for those answers.
ALTER TABLE answers ALTER COLUMN answer_value DROP NOT NULL;
