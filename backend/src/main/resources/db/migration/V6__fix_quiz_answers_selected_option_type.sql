-- Fix selected_option column type in quiz_answers.
-- Hibernate expects VARCHAR(1), but the existing column is CHAR(1).

ALTER TABLE quiz_answers
ALTER COLUMN selected_option
TYPE VARCHAR(1)
USING selected_option::VARCHAR(1);
