-- Fix "infinite recursion detected in policy for relation users".
--
-- The original migration (00001) created a "FOR ALL" admin policy on the
-- `users` table that checks admin role via a subquery on `users` itself:
--
--     EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
--
-- Because that subquery also goes through row-level security on the same
-- table, Postgres must evaluate the policy recursively and eventually
-- bails out with 42P17. The bug also exists on providers, portfolio_photos,
-- provider_specialties, service_templates, admin_actions, and several other
-- tables — every table whose admin policy does this inline EXISTS.
--
-- Fix: extract the admin check into a SECURITY DEFINER helper function.
-- The function runs with the owner's privileges and explicitly bypasses
-- RLS when reading `users`, so nested policy evaluations short-circuit and
-- the recursion is gone. All admin policies are dropped and re-created to
-- use the helper instead of the inline subquery.

-- ───────────────────────────────────────────────────────────────
-- 1. Helper function
-- ───────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Allow anon and authenticated roles to call the helper from within RLS
-- policies. Postgres evaluates policy expressions as the calling role, so
-- both must be permitted.
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ───────────────────────────────────────────────────────────────
-- 2. users
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to users" ON public.users;

CREATE POLICY "Admins full access to users"
  ON public.users
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 3. providers
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to providers" ON public.providers;

CREATE POLICY "Admins full access to providers"
  ON public.providers
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 4. provider_specialties
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to provider_specialties" ON public.provider_specialties;

CREATE POLICY "Admins full access to provider_specialties"
  ON public.provider_specialties
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 5. portfolio_photos
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to portfolio_photos" ON public.portfolio_photos;

CREATE POLICY "Admins full access to portfolio_photos"
  ON public.portfolio_photos
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 6. service_templates
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to service_templates" ON public.service_templates;

CREATE POLICY "Admins full access to service_templates"
  ON public.service_templates
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 7. provider_services
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to provider_services" ON public.provider_services;

CREATE POLICY "Admins full access to provider_services"
  ON public.provider_services
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 8. calendar_slots
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to calendar_slots" ON public.calendar_slots;

CREATE POLICY "Admins full access to calendar_slots"
  ON public.calendar_slots
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 9. bookings
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to bookings" ON public.bookings;

CREATE POLICY "Admins full access to bookings"
  ON public.bookings
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 10. ratings
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to ratings" ON public.ratings;

CREATE POLICY "Admins full access to ratings"
  ON public.ratings
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 11. badges
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to badges" ON public.badges;

CREATE POLICY "Admins full access to badges"
  ON public.badges
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 12. admin_actions — re-apply the append-only policies from 00007
--     using the helper so nothing falls back to the recursive variant.
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to admin_actions" ON public.admin_actions;
DROP POLICY IF EXISTS "Admins can read admin_actions" ON public.admin_actions;
DROP POLICY IF EXISTS "Admins can insert admin_actions" ON public.admin_actions;

CREATE POLICY "Admins can read admin_actions"
  ON public.admin_actions
  FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert admin_actions"
  ON public.admin_actions
  FOR INSERT
  WITH CHECK (public.is_admin());

-- ───────────────────────────────────────────────────────────────
-- 13. travel_pricing_tiers (added in 00004)
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to travel_pricing_tiers" ON public.travel_pricing_tiers;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'travel_pricing_tiers') THEN
    EXECUTE $pol$
      CREATE POLICY "Admins full access to travel_pricing_tiers"
        ON public.travel_pricing_tiers
        FOR ALL
        USING (public.is_admin())
        WITH CHECK (public.is_admin())
    $pol$;
  END IF;
END
$$;

-- ───────────────────────────────────────────────────────────────
-- 14. category_requests (added in 00004)
-- ───────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins full access to category_requests" ON public.category_requests;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'category_requests') THEN
    EXECUTE $pol$
      CREATE POLICY "Admins full access to category_requests"
        ON public.category_requests
        FOR ALL
        USING (public.is_admin())
        WITH CHECK (public.is_admin())
    $pol$;
  END IF;
END
$$;
