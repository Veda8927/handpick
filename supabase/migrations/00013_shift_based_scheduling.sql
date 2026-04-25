-- ============================================================================
-- Shift-based scheduling, time-slot bookings, and percentage pricing rules.
-- ============================================================================
--
-- This replaces the old day-level `calendar_slots` model with a proper
-- weekly-hours + exceptions schema inspired by Fresha, Calendly, and Booksy.
--
-- Summary of changes:
--   1. `pricing_rules` — named percentage adjustments (e.g. "Peak +15%").
--   2. `provider_weekly_hours` — recurring weekly schedule with multi-shift
--      support and an optional pricing rule per shift.
--   3. `provider_schedule_exceptions` — one-off closures or custom hours for
--      specific dates, also with optional pricing rules.
--   4. `bookings` gains `starts_at`, `ends_at`, `base_price`, `adjusted_price`,
--      and `applied_pricing_rule_id`. `booking_date` stays as a generated
--      column so existing queries keep working until the app is updated.
--   5. `provider_services` gains `buffer_after_mins` (Square-style).
--   6. An exclusion constraint on `bookings` prevents any two pending or
--      confirmed bookings from overlapping for the same provider.
--   7. Every existing provider is backfilled with a default Tue–Sat 10–6
--      weekly schedule so no one loses the ability to take bookings.
--   8. Every existing booking's `starts_at` is set from `booking_date` + the
--      provider's salon opening time (10am fallback).
--   9. The old `calendar_slots` table is dropped last.
--
-- All timestamps are stored in UTC but the app treats them in the provider's
-- local timezone (America/Denver for the Fort Collins pilot). When we expand
-- we'll add `providers.timezone text`.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ───────────────────────────────────────────────────────────────
-- 1. Pricing rules
-- ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pricing_rules (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id          UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  name                 TEXT NOT NULL,
  adjustment_percent   SMALLINT NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),

  CHECK (adjustment_percent BETWEEN -50 AND 100),
  CHECK (char_length(name) BETWEEN 1 AND 40),
  UNIQUE (provider_id, name)
);

CREATE INDEX IF NOT EXISTS idx_pricing_rules_provider ON pricing_rules(provider_id);

ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers manage own pricing rules"
  ON pricing_rules FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = pricing_rules.provider_id
        AND providers.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = pricing_rules.provider_id
        AND providers.user_id = auth.uid()
    )
  );

CREATE POLICY "Public read of approved provider pricing rules"
  ON pricing_rules FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = pricing_rules.provider_id
        AND providers.status = 'approved'
    )
  );

CREATE POLICY "Admins full access to pricing_rules"
  ON pricing_rules FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 2. Weekly hours
-- ───────────────────────────────────────────────────────────────
-- day_of_week: 0 = Monday … 6 = Sunday (ISO-style)
-- shift_index: lets a provider have multiple blocks per day (lunch break)
-- Pricing rule per shift is optional.

CREATE TABLE IF NOT EXISTS provider_weekly_hours (
  provider_id       UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  day_of_week       SMALLINT NOT NULL,
  shift_index       SMALLINT NOT NULL DEFAULT 0,
  open_at           TIME NOT NULL,
  close_at          TIME NOT NULL,
  pricing_rule_id   UUID REFERENCES pricing_rules(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  PRIMARY KEY (provider_id, day_of_week, shift_index),
  CHECK (day_of_week BETWEEN 0 AND 6),
  CHECK (shift_index BETWEEN 0 AND 2),
  CHECK (close_at > open_at)
);

CREATE INDEX IF NOT EXISTS idx_provider_weekly_hours_provider
  ON provider_weekly_hours(provider_id);

ALTER TABLE provider_weekly_hours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers manage own weekly hours"
  ON provider_weekly_hours FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_weekly_hours.provider_id
        AND providers.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_weekly_hours.provider_id
        AND providers.user_id = auth.uid()
    )
  );

CREATE POLICY "Public read of approved provider hours"
  ON provider_weekly_hours FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_weekly_hours.provider_id
        AND providers.status = 'approved'
    )
  );

CREATE POLICY "Admins full access to provider_weekly_hours"
  ON provider_weekly_hours FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 3. Schedule exceptions
-- ───────────────────────────────────────────────────────────────
-- One row per (provider, date) that deviates from the weekly schedule.
-- Types: 'closed' = day is off; 'custom_hours' = use open_at/close_at instead.

CREATE TYPE exception_type AS ENUM ('closed', 'custom_hours');

CREATE TABLE IF NOT EXISTS provider_schedule_exceptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id       UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  exception_date    DATE NOT NULL,
  type              exception_type NOT NULL,
  open_at           TIME,
  close_at          TIME,
  pricing_rule_id   UUID REFERENCES pricing_rules(id) ON DELETE SET NULL,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (provider_id, exception_date),
  CHECK (
    (type = 'closed' AND open_at IS NULL AND close_at IS NULL)
    OR
    (type = 'custom_hours' AND open_at IS NOT NULL AND close_at IS NOT NULL AND close_at > open_at)
  ),
  CHECK (char_length(coalesce(notes, '')) <= 200)
);

CREATE INDEX IF NOT EXISTS idx_provider_schedule_exceptions_provider_date
  ON provider_schedule_exceptions(provider_id, exception_date);

ALTER TABLE provider_schedule_exceptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers manage own exceptions"
  ON provider_schedule_exceptions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_schedule_exceptions.provider_id
        AND providers.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_schedule_exceptions.provider_id
        AND providers.user_id = auth.uid()
    )
  );

CREATE POLICY "Public read of approved provider exceptions"
  ON provider_schedule_exceptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM providers
      WHERE providers.id = provider_schedule_exceptions.provider_id
        AND providers.status = 'approved'
    )
  );

CREATE POLICY "Admins full access to provider_schedule_exceptions"
  ON provider_schedule_exceptions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 4. Service buffer time
-- ───────────────────────────────────────────────────────────────

ALTER TABLE provider_services
  ADD COLUMN IF NOT EXISTS buffer_after_mins SMALLINT NOT NULL DEFAULT 0
  CHECK (buffer_after_mins BETWEEN 0 AND 60);

-- ───────────────────────────────────────────────────────────────
-- 5. Booking time range + pricing breakdown
-- ───────────────────────────────────────────────────────────────
-- We keep booking_date as a stored generated column so legacy readers (emails,
-- cron, admin tables) keep working until they're migrated. New code reads
-- starts_at / ends_at directly.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS starts_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ends_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS base_price       NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS adjusted_price   NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS applied_pricing_rule_id UUID REFERENCES pricing_rules(id) ON DELETE SET NULL;

-- Backfill starts_at for existing rows. The old schema only had a date, so we
-- use 10:00 America/Denver as the first fallback appointment and then place
-- same-provider same-day legacy rows back-to-back. That keeps real historical
-- data compatible with the overlap exclusion constraint added below.
WITH legacy_booking_ranges AS (
  SELECT
    b.id,
    b.booking_date,
    COALESCE(ps.duration_mins, 60) + COALESCE(ps.buffer_after_mins, 0) AS duration_mins,
    COALESCE(
      SUM(COALESCE(ps.duration_mins, 60) + COALESCE(ps.buffer_after_mins, 0))
      OVER (
        PARTITION BY b.provider_id, b.booking_date
        ORDER BY b.created_at, b.id
        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
      ),
      0
    ) AS offset_mins
  FROM bookings b
  LEFT JOIN provider_services ps ON ps.id = b.service_id
  WHERE b.starts_at IS NULL
),
backfilled_booking_ranges AS (
  SELECT
    id,
    (booking_date::text || ' 10:00:00 America/Denver')::timestamptz
      + (offset_mins || ' minutes')::interval AS starts_at,
    duration_mins
  FROM legacy_booking_ranges
)
UPDATE bookings b
SET
  starts_at = r.starts_at,
  ends_at = r.starts_at + (r.duration_mins || ' minutes')::interval,
  base_price = b.agreed_price,
  adjusted_price = b.agreed_price
FROM backfilled_booking_ranges r
WHERE b.id = r.id;

ALTER TABLE bookings
  ALTER COLUMN starts_at SET NOT NULL,
  ALTER COLUMN ends_at SET NOT NULL,
  ALTER COLUMN base_price SET NOT NULL,
  ALTER COLUMN adjusted_price SET NOT NULL;

-- booking_date was originally stored manually. Convert it to a generated
-- column driven by starts_at so downstream code can still filter by date
-- until it's migrated to use starts_at directly.
ALTER TABLE bookings DROP COLUMN IF EXISTS booking_date;
ALTER TABLE bookings
  ADD COLUMN booking_date DATE
  GENERATED ALWAYS AS ((starts_at AT TIME ZONE 'America/Denver')::date) STORED;

CREATE INDEX IF NOT EXISTS idx_bookings_provider_starts_at
  ON bookings(provider_id, starts_at);

CREATE INDEX IF NOT EXISTS idx_bookings_provider_booking_date
  ON bookings(provider_id, booking_date);

-- ───────────────────────────────────────────────────────────────
-- 6. Overlap exclusion constraint
-- ───────────────────────────────────────────────────────────────
-- Prevents two pending/confirmed bookings from overlapping for the same
-- provider. Uses a btree_gist GiST index with the tstzrange && operator.
-- Cancelled, completed, auto_cancelled, and flagged bookings are excluded so
-- completed history doesn't block future bookings on the same time slot.

ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_no_provider_overlap;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_no_provider_overlap
  EXCLUDE USING gist (
    provider_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status IN ('pending', 'confirmed'));

-- ───────────────────────────────────────────────────────────────
-- 7. Backfill default weekly hours for every existing provider
-- ───────────────────────────────────────────────────────────────
-- Anyone who already exists gets Tue–Sat 10am–6pm (standard hair-salon
-- default). Providers who haven't set hours yet will land on the new
-- "Hours & pricing" page with a sensible starting schedule instead of an
-- empty calendar.

INSERT INTO provider_weekly_hours (provider_id, day_of_week, shift_index, open_at, close_at)
SELECT p.id, dow, 0, '10:00'::time, '18:00'::time
FROM providers p
CROSS JOIN (VALUES (1), (2), (3), (4), (5)) AS d(dow)  -- Tue..Sat
ON CONFLICT (provider_id, day_of_week, shift_index) DO NOTHING;

-- ───────────────────────────────────────────────────────────────
-- 8. Drop the old calendar_slots table
-- ───────────────────────────────────────────────────────────────

DROP TABLE IF EXISTS calendar_slots CASCADE;
