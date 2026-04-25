/**
 * Database Reset Script
 *
 * Deletes ALL data from every table except service_templates (seed data).
 * Creates a single admin user for accessing the admin panel.
 *
 * Usage:
 *   npx tsx scripts/reset-db.ts
 *
 * Requires: SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in .env.local
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Admin credentials for the reset
const ADMIN_EMAIL = "admin@handpick.pro";
const ADMIN_PASSWORD = "Admin123!@#";

async function resetDatabase() {
  console.log("Starting database reset...\n");

  // 1. Delete data from all tables (order matters due to foreign keys)
  const tablesToClear = [
    "admin_actions",
    "notifications",
    "ratings",
    "bookings",
    "badges",
    "provider_schedule_exceptions",
    "provider_weekly_hours",
    "pricing_rules",
    "provider_services",
    "portfolio_photos",
    "provider_specialties",
    "travel_pricing_tiers",
    "category_requests",
    "login_attempts",
    "providers",
    // users is handled via auth API below
  ];

  for (const table of tablesToClear) {
    const { error } = await supabase.from(table).delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      console.warn(`  Warning clearing ${table}: ${error.message}`);
    } else {
      console.log(`  Cleared: ${table}`);
    }
  }

  // 2. Delete all auth users
  const { data: authUsers } = await supabase.auth.admin.listUsers();
  if (authUsers?.users) {
    for (const user of authUsers.users) {
      // Delete from users table first (if RLS allows)
      await supabase.from("users").delete().eq("id", user.id);
      // Then delete auth user
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      if (error) {
        console.warn(`  Warning deleting auth user ${user.email}: ${error.message}`);
      } else {
        console.log(`  Deleted auth user: ${user.email}`);
      }
    }
  }

  console.log("\n  All data cleared.\n");

  // 3. Create admin user
  console.log("Creating admin user...");
  const { data: adminAuth, error: adminAuthError } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
  });

  if (adminAuthError) {
    console.error(`  Failed to create admin auth user: ${adminAuthError.message}`);
    process.exit(1);
  }

  // Insert into users table with admin role
  const { error: adminProfileError } = await supabase.from("users").insert({
    id: adminAuth.user.id,
    email: ADMIN_EMAIL,
    full_name: "Admin",
    first_name: "Admin",
    last_name: "",
    role: "admin",
  });

  if (adminProfileError) {
    console.error(`  Failed to create admin profile: ${adminProfileError.message}`);
    process.exit(1);
  }

  console.log(`\n  Admin user created successfully!`);
  console.log(`  ──────────────────────────────────`);
  console.log(`  Email:    ${ADMIN_EMAIL}`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
  console.log(`  Login at: /admin/login`);
  console.log(`  ──────────────────────────────────\n`);

  console.log("Database reset complete. Service templates (seed data) preserved.");
}

resetDatabase().catch((err) => {
  console.error("Reset failed:", err);
  process.exit(1);
});
