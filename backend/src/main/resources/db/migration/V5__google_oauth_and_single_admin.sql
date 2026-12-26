-- ==============================================================
-- V5: GOOGLE OAUTH 2.0, SINGLE-ADMIN ENFORCEMENT & PASSWORD ROTATION
-- ==============================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS google_subject VARCHAR(128) UNIQUE,
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL',
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE users
    ADD CONSTRAINT chk_user_auth_provider
        CHECK (auth_provider IN ('LOCAL', 'GOOGLE'));

-- Database-level guarantee: AT MOST ONE ADMIN ACCOUNT CAN EVER EXIST
CREATE UNIQUE INDEX IF NOT EXISTS uq_single_admin_role
    ON users ((role))
    WHERE role = 'ADMIN';
