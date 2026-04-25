-- ============================================================
-- Handpick — Complete Supabase Schema
-- PRD Section 8: All tables, RLS, indexes, triggers
-- ============================================================

-- ============================================================
-- 0. ENUM TYPES
-- ============================================================

CREATE TYPE user_role AS ENUM ('customer', 'provider', 'admin');

CREATE TYPE provider_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');

CREATE TYPE specialty_type AS ENUM (
  'cuts_styling', 'color', 'curly_textured',
  'braids_locs', 'extensions', 'beard_grooming'
);

CREATE TYPE photo_category AS ENUM (
  'cuts', 'color', 'curly', 'braids', 'events', 'other'
);

CREATE TYPE calendar_slot_status AS ENUM (
  'available', 'discounted', 'premium', 'unavailable'
);

CREATE TYPE booking_service_type AS ENUM ('salon_visit', 'home_visit');

CREATE TYPE booking_status AS ENUM (
  'pending', 'confirmed', 'auto_cancelled',
  'cancelled_by_customer', 'cancelled_by_provider',
  'completed', 'flagged'
);

CREATE TYPE badge_type AS ENUM (
  'satisfaction_guarantee', 'new_verified', 'verified_pro'
);

CREATE TYPE badge_status AS ENUM ('active', 'revoked', 'expired');

CREATE TYPE admin_action_type AS ENUM (
  'provider_approved', 'provider_rejected', 'provider_feedback',
  'badge_granted', 'badge_revoked', 'account_suspended', 'flag_resolved'
);

CREATE TYPE admin_target_type AS ENUM (
  'provider', 'customer', 'booking', 'badge'
);

CREATE TYPE notification_trigger AS ENUM (
  'booking_received', 'booking_confirmed', 'booking_auto_cancelled',
  'rating_reminder', 'review_received', 'badge_approved'
);

CREATE TYPE email_delivery_status AS ENUM ('sent', 'delivered', 'failed');


-- ============================================================
-- 1. UPDATED_AT TRIGGER FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================
-- 2. TABLES
-- ============================================================

-- 2.1 users
CREATE TABLE users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  email       TEXT NOT NULL UNIQUE,
  full_name   TEXT NOT NULL,
  phone       TEXT,
  role        user_role NOT NULL DEFAULT 'customer',
  avatar_url  TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2.2 providers
CREATE TABLE providers (
  id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT UNIQUE,
  slug                            TEXT NOT NULL UNIQUE,
  bio                             TEXT,
  years_experience                SMALLINT,
  instagram_url                   TEXT,
  status                          provider_status NOT NULL DEFAULT 'pending',
  admin_notes                     TEXT,
  salon_address_full              TEXT,
  salon_neighbourhood             TEXT,
  salon_lat                       DECIMAL(10,7),
  salon_lng                       DECIMAL(10,7),
  home_visits_enabled             BOOLEAN NOT NULL DEFAULT false,
  home_visit_radius_miles         SMALLINT,
  home_visit_surcharge            DECIMAL(6,2),
  parking_note                    TEXT,
  satisfaction_guarantee_active   BOOLEAN NOT NULL DEFAULT false,
  satisfaction_guarantee_approved_at TIMESTAMPTZ,
  cancellation_strikes            SMALLINT NOT NULL DEFAULT 0,
  response_rate_percent           SMALLINT,
  avg_rating                      DECIMAL(2,1),
  review_count                    SMALLINT NOT NULL DEFAULT 0,
  profile_views                   INTEGER NOT NULL DEFAULT 0,
  is_featured                     BOOLEAN NOT NULL DEFAULT false,
  created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER providers_updated_at
  BEFORE UPDATE ON providers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2.3 provider_specialties
CREATE TABLE provider_specialties (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id  UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  specialty    specialty_type NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider_id, specialty)
);


-- 2.4 portfolio_photos
CREATE TABLE portfolio_photos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id     UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  storage_url     TEXT NOT NULL,
  category        photo_category NOT NULL DEFAULT 'other',
  is_before_after BOOLEAN NOT NULL DEFAULT false,
  pair_id         UUID,
  sort_order      SMALLINT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- 2.5 service_templates (seed data — read-only reference)
CREATE TABLE service_templates (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                    TEXT NOT NULL,
  category                TEXT NOT NULL,
  suggested_duration_mins SMALLINT,
  sort_order              SMALLINT NOT NULL DEFAULT 0
);


-- 2.6 provider_services
CREATE TABLE provider_services (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id          UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  template_id          UUID REFERENCES service_templates(id) ON DELETE SET NULL,
  custom_name          TEXT,
  description          TEXT,
  price                DECIMAL(7,2) NOT NULL,
  duration_mins        SMALLINT NOT NULL,
  home_visit_available BOOLEAN NOT NULL DEFAULT false,
  is_active            BOOLEAN NOT NULL DEFAULT true,
  sort_order           SMALLINT NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER provider_services_updated_at
  BEFORE UPDATE ON provider_services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2.7 calendar_slots
CREATE TABLE calendar_slots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id     UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  slot_date       DATE NOT NULL,
  status          calendar_slot_status NOT NULL DEFAULT 'available',
  price_override  DECIMAL(7,2),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider_id, slot_date)
);

CREATE TRIGGER calendar_slots_updated_at
  BEFORE UPDATE ON calendar_slots
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2.8 bookings
CREATE TABLE bookings (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id                 UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id                 UUID NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  service_id                  UUID NOT NULL REFERENCES provider_services(id) ON DELETE RESTRICT,
  booking_date                DATE NOT NULL,
  service_type                booking_service_type NOT NULL,
  customer_address            TEXT,
  customer_note               TEXT,
  agreed_price                DECIMAL(7,2) NOT NULL,
  home_visit_surcharge        DECIMAL(6,2) NOT NULL DEFAULT 0,
  status                      booking_status NOT NULL DEFAULT 'pending',
  pending_expires_at          TIMESTAMPTZ,
  satisfaction_guarantee_used BOOLEAN NOT NULL DEFAULT false,
  misuse_flag_raised          BOOLEAN NOT NULL DEFAULT false,
  misuse_flag_notes           TEXT,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 2.9 ratings
CREATE TABLE ratings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id        UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT UNIQUE,
  customer_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id       UUID NOT NULL REFERENCES providers(id) ON DELETE RESTRICT,
  stars             SMALLINT NOT NULL CHECK (stars >= 1 AND stars <= 5),
  review_text       TEXT,
  photo_url         TEXT,
  provider_response TEXT,
  is_visible        BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at        TIMESTAMPTZ
);


-- 2.10 badges
CREATE TABLE badges (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id  UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  badge_type   badge_type NOT NULL,
  status       badge_status NOT NULL DEFAULT 'active',
  granted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  granted_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  revoked_at   TIMESTAMPTZ,
  revoked_by   UUID REFERENCES users(id) ON DELETE SET NULL
);


-- 2.11 admin_actions
CREATE TABLE admin_actions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action_type  admin_action_type NOT NULL,
  target_id    UUID NOT NULL,
  target_type  admin_target_type NOT NULL,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- 2.12 notifications
CREATE TABLE notifications (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trigger_event  notification_trigger NOT NULL,
  reference_id   UUID,
  sent_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  email_status   email_delivery_status NOT NULL DEFAULT 'sent'
);


-- ============================================================
-- 3. INDEXES
-- ============================================================

CREATE INDEX idx_providers_slug ON providers(slug);
CREATE INDEX idx_providers_status ON providers(status);
CREATE INDEX idx_providers_user_id ON providers(user_id);

CREATE INDEX idx_provider_specialties_provider_id ON provider_specialties(provider_id);

CREATE INDEX idx_portfolio_photos_provider_id ON portfolio_photos(provider_id);

CREATE INDEX idx_provider_services_provider_id ON provider_services(provider_id);

CREATE INDEX idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX idx_bookings_provider_id ON bookings(provider_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_booking_date ON bookings(booking_date);

CREATE INDEX idx_ratings_provider_id ON ratings(provider_id);

CREATE INDEX idx_badges_provider_id ON badges(provider_id);

CREATE INDEX idx_admin_actions_admin_id ON admin_actions(admin_id);
CREATE INDEX idx_admin_actions_target ON admin_actions(target_id, target_type);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);


-- ============================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ── USERS ──

CREATE POLICY "Users can read own record"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own record"
  ON users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own record"
  ON users FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins full access to users"
  ON users FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Public can read basic user info"
  ON users FOR SELECT
  USING (true);


-- ── PROVIDERS ──

CREATE POLICY "Approved providers are publicly readable"
  ON providers FOR SELECT
  USING (status = 'approved' OR user_id = auth.uid());

CREATE POLICY "Providers can update own record"
  ON providers FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Providers can insert own record"
  ON providers FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins full access to providers"
  ON providers FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── PROVIDER SPECIALTIES ──

CREATE POLICY "Specialties are publicly readable"
  ON provider_specialties FOR SELECT
  USING (true);

CREATE POLICY "Providers manage own specialties"
  ON provider_specialties FOR ALL
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to specialties"
  ON provider_specialties FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── PORTFOLIO PHOTOS ──

CREATE POLICY "Portfolio photos are publicly readable"
  ON portfolio_photos FOR SELECT
  USING (true);

CREATE POLICY "Providers manage own photos"
  ON portfolio_photos FOR ALL
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to photos"
  ON portfolio_photos FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── SERVICE TEMPLATES ──

CREATE POLICY "Service templates are publicly readable"
  ON service_templates FOR SELECT
  USING (true);

CREATE POLICY "Admins manage service templates"
  ON service_templates FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── PROVIDER SERVICES ──

CREATE POLICY "Active services are publicly readable"
  ON provider_services FOR SELECT
  USING (is_active = true OR provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid()));

CREATE POLICY "Providers manage own services"
  ON provider_services FOR ALL
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to services"
  ON provider_services FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── CALENDAR SLOTS ──

CREATE POLICY "Calendar slots are publicly readable"
  ON calendar_slots FOR SELECT
  USING (true);

CREATE POLICY "Providers manage own calendar"
  ON calendar_slots FOR ALL
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to calendar"
  ON calendar_slots FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── BOOKINGS ──

CREATE POLICY "Customers read own bookings"
  ON bookings FOR SELECT
  USING (customer_id = auth.uid());

CREATE POLICY "Providers read bookings for their services"
  ON bookings FOR SELECT
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Customers can create bookings"
  ON bookings FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Customers can update own bookings"
  ON bookings FOR UPDATE
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Providers can update bookings for their services"
  ON bookings FOR UPDATE
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to bookings"
  ON bookings FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── RATINGS ──

CREATE POLICY "Visible ratings are publicly readable"
  ON ratings FOR SELECT
  USING (is_visible = true);

CREATE POLICY "Customers can insert own ratings"
  ON ratings FOR INSERT
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Providers can update response on their ratings"
  ON ratings FOR UPDATE
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Customers read own ratings"
  ON ratings FOR SELECT
  USING (customer_id = auth.uid());

CREATE POLICY "Admins full access to ratings"
  ON ratings FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── BADGES ──

CREATE POLICY "Active badges are publicly readable"
  ON badges FOR SELECT
  USING (status = 'active');

CREATE POLICY "Providers read own badges"
  ON badges FOR SELECT
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins full access to badges"
  ON badges FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── ADMIN ACTIONS ──

CREATE POLICY "Admins full access to admin_actions"
  ON admin_actions FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ── NOTIFICATIONS ──

CREATE POLICY "Users read own notifications"
  ON notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins full access to notifications"
  ON notifications FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- ============================================================
-- 5. SEED DATA — SERVICE TEMPLATES
-- ============================================================

INSERT INTO service_templates (name, category, suggested_duration_mins, sort_order) VALUES
  ('Women''s haircut',    'hair', 60,  1),
  ('Men''s haircut',      'hair', 30,  2),
  ('Children''s cut',     'hair', 30,  3),
  ('Blowout & style',    'hair', 45,  4),
  ('Full highlights',    'hair', 120, 5),
  ('Partial highlights', 'hair', 90,  6),
  ('Balayage',           'hair', 150, 7),
  ('Full color',         'hair', 90,  8),
  ('Color correction',   'hair', 180, 9),
  ('Braids & locs',      'hair', 120, 10),
  ('Beard trim',         'hair', 20,  11);
