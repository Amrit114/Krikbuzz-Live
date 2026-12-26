-- Fix CHAR(1) -> VARCHAR(1) column types to match Hibernate schema validation.

ALTER TABLE quiz_answers
ALTER COLUMN selected_option
TYPE VARCHAR(1)
USING selected_option::VARCHAR(1);

ALTER TABLE quiz_questions
ALTER COLUMN correct_option
TYPE VARCHAR(1)
USING correct_option::VARCHAR(1);
