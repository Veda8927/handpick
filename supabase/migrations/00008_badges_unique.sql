-- Prevent duplicate active badges of the same type for the same provider.
-- Without this, two admins approving a pending provider concurrently could
-- both insert the New & Verified badge, leaving the provider with two copies
-- and polluting any count that rolls up badges.
--
-- We use a partial unique index scoped to active badges so historical
-- (revoked or expired) copies aren't blocked — a provider can earn a badge,
-- lose it, and re-earn it later.

-- Clean up any pre-existing duplicates before adding the constraint so the
-- migration is idempotent on existing pilots. For each (provider_id,
-- badge_type) pair with multiple active rows, keep the earliest and mark
-- the rest revoked with a note.
WITH ranked AS (
  SELECT
    id,
    provider_id,
    badge_type,
    row_number() OVER (
      PARTITION BY provider_id, badge_type
      ORDER BY granted_at ASC, id ASC
    ) AS rn
  FROM badges
  WHERE status = 'active'
)
UPDATE badges
SET status = 'revoked'
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS badges_active_provider_type_unique
  ON badges(provider_id, badge_type)
  WHERE status = 'active';
