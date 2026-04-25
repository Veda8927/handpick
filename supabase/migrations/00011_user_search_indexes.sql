-- Indexes that back the admin customer/provider search.
--
-- The admin UI lets operators search users by name or email via an
-- ilike filter (src/app/(admin)/admin/customers/page.tsx). Without these
-- indexes every search does a full table scan on `users`, which gets
-- prohibitively slow once the pilot grows past a few thousand rows.
--
-- We use Postgres trigram (pg_trgm) GIN indexes because `ilike '%term%'`
-- cannot use a plain btree index. pg_trgm ships with Supabase and is
-- the standard choice for case-insensitive substring search.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_users_full_name_trgm
  ON users USING gin (full_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_users_email_trgm
  ON users USING gin (email gin_trgm_ops);

-- Also add a plain btree on `role` so the admin listings, which always
-- filter `WHERE role = 'customer'` or similar, don't scan unrelated roles.
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
