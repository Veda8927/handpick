-- Harden the admin_actions audit log so even admins cannot tamper with it.
--
-- Before: a single `FOR ALL` policy granted admins SELECT, INSERT, UPDATE,
-- and DELETE. That means any admin could delete rows describing their own
-- actions, defeating the point of an audit log.
--
-- After: admins can read the log and insert new rows, but UPDATE and DELETE
-- are disallowed for everyone (admins included). Rows are effectively
-- append-only.
--
-- This migration drops the old policy and replaces it with split policies.
-- The service role still bypasses RLS and is what the application uses for
-- mutations, so the server code continues to work unchanged.

DROP POLICY IF EXISTS "Admins full access to admin_actions" ON admin_actions;

-- Admins can read the full audit log.
CREATE POLICY "Admins can read admin_actions"
  ON admin_actions FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

-- Admins can append new audit rows (the server usually writes these with
-- the service role, but we keep this policy for completeness).
CREATE POLICY "Admins can insert admin_actions"
  ON admin_actions FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

-- UPDATE and DELETE are intentionally NOT defined — no one (other than the
-- service role bypassing RLS) can modify or remove audit rows. If you ever
-- need to prune old rows, do it via a carefully reviewed migration, not a
-- runtime action.
