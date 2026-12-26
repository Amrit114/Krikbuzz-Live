-- Fix correct_option column type in quiz_questions.
-- Hibernate expects VARCHAR(1), but the existing column is CHAR(1).

ALTER TABLE quiz_questions
ALTER COLUMN correct_option
TYPE VARCHAR(1)
USING correct_option::VARCHAR(1);
