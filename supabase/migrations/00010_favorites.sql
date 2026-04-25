-- Customer favorites: a saved list of providers accessible from
-- /account/favorites. Referenced by the PRD (customer dashboard section):
--   "Heart icon on any profile saves it. Saved stylists listed here with
--    quick-book access."
--
-- The feature already has UI and server-action scaffolding
-- (src/app/(customer)/account/favorites/*); this migration adds the missing
-- table so the feature actually works at runtime.

CREATE TABLE IF NOT EXISTS favorites (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id  UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (customer_id, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_customer ON favorites(customer_id);
CREATE INDEX IF NOT EXISTS idx_favorites_provider ON favorites(provider_id);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

-- A customer can see, add, and remove their own favorites. Nothing more.
CREATE POLICY "Customers manage own favorites"
  ON favorites FOR ALL
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());
