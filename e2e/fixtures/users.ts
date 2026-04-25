/**
 * Test user fixtures — creates and tears down users via Supabase admin API.
 * Uses test+{timestamp}@handpick.test emails so they're easy to clean up.
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  throw new Error(
    "E2E tests require NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

export interface TestUser {
  id: string;
  email: string;
  password: string;
  role: "customer" | "provider" | "admin";
}

/**
 * Create a test user with auto-confirmed email (skips verification).
 * Returns the credentials so tests can log in as this user.
 */
export async function createTestUser(
  role: "customer" | "provider" | "admin" = "customer",
  suffix = ""
): Promise<TestUser> {
  const stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const email = `test+${role}-${stamp}${suffix}@handpick.test`;
  const password = "TestPassword123!";

  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Test ${role} ${stamp}` },
  });

  if (authError || !authUser.user) {
    throw new Error(`Failed to create auth user: ${authError?.message}`);
  }

  // Create users table row
  const { error: profileError } = await admin.from("users").upsert(
    {
      id: authUser.user.id,
      email,
      full_name: `Test ${role} ${stamp}`,
      role,
    },
    { onConflict: "id" }
  );

  if (profileError) {
    // Clean up auth user if profile insert fails
    await admin.auth.admin.deleteUser(authUser.user.id);
    throw new Error(`Failed to create profile: ${profileError.message}`);
  }

  return { id: authUser.user.id, email, password, role };
}

/**
 * Delete a test user (auth + profile + any related rows).
 */
export async function deleteTestUser(userId: string): Promise<void> {
  // Delete profile first (FK constraint)
  await admin.from("users").delete().eq("id", userId);
  // Then delete auth user
  await admin.auth.admin.deleteUser(userId);
}

/**
 * Clean up ALL test users (emails ending with @handpick.test).
 * Safety net in case tests crash before cleanup.
 */
export async function cleanupAllTestUsers(): Promise<number> {
  const { data: users } = await admin
    .from("users")
    .select("id, email")
    .like("email", "%@handpick.test");

  if (!users?.length) return 0;

  for (const u of users) {
    await admin.from("users").delete().eq("id", u.id);
    await admin.auth.admin.deleteUser(u.id);
  }
  return users.length;
}

/**
 * Read a user's current state from DB (for asserting deactivated_at, etc.)
 */
export async function getUser(userId: string) {
  const { data } = await admin.from("users").select("*").eq("id", userId).single();
  return data;
}
