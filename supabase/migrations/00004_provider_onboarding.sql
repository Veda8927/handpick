-- Migration: Provider onboarding improvements
-- Adds: draft/needs_revision status, travel pricing tiers, category requests, profile setup tracking

-- 1. Add new provider status values
ALTER TYPE provider_status ADD VALUE IF NOT EXISTS 'draft';
ALTER TYPE provider_status ADD VALUE IF NOT EXISTS 'needs_revision';

-- 2. Add profile completion tracking to providers
ALTER TABLE providers ADD COLUMN IF NOT EXISTS profile_submitted_at TIMESTAMPTZ;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS setup_completed_at TIMESTAMPTZ;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS service_category TEXT; -- the selected category slug from onboarding

-- 3. Travel pricing tiers (replaces flat surcharge)
CREATE TABLE IF NOT EXISTS travel_pricing_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  min_distance DECIMAL(5,1) NOT NULL DEFAULT 0,
  max_distance DECIMAL(5,1), -- NULL means "and beyond"
  surcharge DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_travel_tiers_provider ON travel_pricing_tiers(provider_id);

-- RLS for travel_pricing_tiers
ALTER TABLE travel_pricing_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers manage own travel tiers"
  ON travel_pricing_tiers FOR ALL
  USING (provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Public read travel tiers for approved providers"
  ON travel_pricing_tiers FOR SELECT
  USING (provider_id IN (SELECT id FROM providers WHERE status = 'approved'));

CREATE POLICY "Admin full access travel tiers"
  ON travel_pricing_tiers FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- 4. Category requests (for missing professions)
CREATE TABLE IF NOT EXISTS category_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  requested_name TEXT NOT NULL,
  category_suggestion TEXT,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'mapped', 'rejected')),
  admin_notes TEXT,
  mapped_to TEXT, -- existing category slug if mapped
  created_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

-- RLS for category_requests
ALTER TABLE category_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own category requests"
  ON category_requests FOR ALL
  USING (user_id = auth.uid());

CREATE POLICY "Admin full access category requests"
  ON category_requests FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));
