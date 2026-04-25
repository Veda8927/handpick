-- Migration: Split full_name into first/last, add cover image
-- Adds: first_name, last_name to users; cover_url to providers

-- 1. Add first_name and last_name columns to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name TEXT;

-- 2. Backfill from existing full_name
UPDATE users
SET
  first_name = split_part(full_name, ' ', 1),
  last_name  = CASE
    WHEN position(' ' IN full_name) > 0
    THEN substring(full_name FROM position(' ' IN full_name) + 1)
    ELSE ''
  END
WHERE first_name IS NULL;

-- 3. Make them NOT NULL with defaults for safety
ALTER TABLE users ALTER COLUMN first_name SET DEFAULT '';
ALTER TABLE users ALTER COLUMN last_name SET DEFAULT '';
ALTER TABLE users ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE users ALTER COLUMN last_name SET NOT NULL;

-- 4. Add cover_url to providers
ALTER TABLE providers ADD COLUMN IF NOT EXISTS cover_url TEXT;
