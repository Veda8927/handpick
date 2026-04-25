import { createClient } from "@supabase/supabase-js";

// Service-role client that bypasses RLS.
// Only use server-side for admin operations where the user session
// is not yet established (e.g., provider onboarding after signUp).
export const createAdminClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
