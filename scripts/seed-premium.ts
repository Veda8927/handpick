/**
 * Premium seed script for Handpick
 * Deletes all existing data (except admin), then creates 8 premium providers,
 * 3 customers, bookings, ratings, and 30 days of calendar slots.
 *
 * Run: npx tsx scripts/seed-premium.ts
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local before running this script."
  );
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const PASSWORD = "Test1234!";
const ADMIN_EMAIL = "admin@handpick.com";

// ─── Provider Data ───────────────────────────────────────────────────────────

interface ProviderSeed {
  email: string;
  fullName: string;
  phone: string;
  bio: string;
  yearsExperience: number;
  instagramUrl: string | null;
  salonAddress: string;
  neighbourhood: string;
  salonLat: number;
  salonLng: number;
  homeVisits: boolean;
  homeVisitRadius: number | null;
  homeVisitSurcharge: number | null;
  parkingNote: string | null;
  specialties: string[];
  satisfactionGuarantee: boolean;
  isFeatured: boolean;
  avgRating: number | null;
  reviewCount: number;
  avatarUrl: string;
  portfolioPhotos: { url: string; category: string }[];
  services: { templateName: string; price: number; duration: number; homeVisit: boolean }[];
  hasNewVerifiedBadge?: boolean;
}

const PROVIDERS: ProviderSeed[] = [
  {
    email: "sofia@demo.handpick.com",
    fullName: "Sofia Martinez",
    phone: "970-555-0101",
    bio: "Color transformation artist. Balayage, highlights, and vivid colors that turn heads.",
    yearsExperience: 8,
    instagramUrl: "https://instagram.com/sofiamartinezhair",
    salonAddress: "123 S College Ave, Fort Collins, CO 80524",
    neighbourhood: "Old Town, Fort Collins",
    salonLat: 40.5853,
    salonLng: -105.0844,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: "Free street parking on Mason St",
    specialties: ["color"],
    satisfactionGuarantee: true,
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 47,
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1596178060671-7a80dc8059ea?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=600&h=450&fit=crop&q=80", category: "color" },
    ],
    services: [
      { templateName: "Women's haircut", price: 75, duration: 60, homeVisit: false },
      { templateName: "Balayage", price: 195, duration: 150, homeVisit: false },
      { templateName: "Full highlights", price: 150, duration: 120, homeVisit: false },
      { templateName: "Full color", price: 120, duration: 90, homeVisit: false },
      { templateName: "Blowout & style", price: 50, duration: 45, homeVisit: false },
    ],
  },
  {
    email: "marcus@demo.handpick.com",
    fullName: "Marcus Chen",
    phone: "970-555-0202",
    bio: "Clean cuts, sharp fades. Precision is my craft.",
    yearsExperience: 6,
    instagramUrl: "https://instagram.com/marcuschencuts",
    salonAddress: "456 E Mountain Ave, Fort Collins, CO 80524",
    neighbourhood: "Midtown, Fort Collins",
    salonLat: 40.5750,
    salonLng: -105.0750,
    homeVisits: true,
    homeVisitRadius: 10,
    homeVisitSurcharge: 15,
    parkingNote: "Parking lot behind the building",
    specialties: ["cuts_styling"],
    satisfactionGuarantee: true,
    isFeatured: true,
    avgRating: 4.8,
    reviewCount: 62,
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600&h=450&fit=crop&q=80", category: "cuts" },
    ],
    services: [
      { templateName: "Men's haircut", price: 35, duration: 30, homeVisit: true },
      { templateName: "Beard trim", price: 20, duration: 20, homeVisit: true },
      { templateName: "Children's cut", price: 25, duration: 30, homeVisit: true },
      { templateName: "Blowout & style", price: 40, duration: 45, homeVisit: true },
    ],
  },
  {
    email: "ava@demo.handpick.com",
    fullName: "Ava Thompson",
    phone: "970-555-0303",
    bio: "Curly hair whisperer. Every curl pattern deserves a custom approach.",
    yearsExperience: 5,
    instagramUrl: "https://instagram.com/avathompsoncurls",
    salonAddress: "789 W Laurel St, Fort Collins, CO 80521",
    neighbourhood: "Campus West, Fort Collins",
    salonLat: 40.5730,
    salonLng: -105.0950,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: null,
    specialties: ["curly_textured"],
    satisfactionGuarantee: true,
    isFeatured: true,
    avgRating: 4.9,
    reviewCount: 38,
    avatarUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&h=450&fit=crop&q=80", category: "curly" },
      { url: "https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?w=600&h=450&fit=crop&q=80", category: "curly" },
      { url: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&h=450&fit=crop&q=80", category: "curly" },
      { url: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=600&h=450&fit=crop&q=80", category: "curly" },
      { url: "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=600&h=450&fit=crop&q=80", category: "curly" },
    ],
    services: [
      { templateName: "Women's haircut", price: 65, duration: 60, homeVisit: false },
      { templateName: "Color correction", price: 230, duration: 180, homeVisit: false },
      { templateName: "Full color", price: 100, duration: 90, homeVisit: false },
      { templateName: "Blowout & style", price: 45, duration: 45, homeVisit: false },
    ],
  },
  {
    email: "jordan@demo.handpick.com",
    fullName: "Jordan Blake",
    phone: "970-555-0404",
    bio: "12 years of braids, locs, and protective styles. Your hair, your culture, my art.",
    yearsExperience: 12,
    instagramUrl: "https://instagram.com/jordanblakebraids",
    salonAddress: "321 N College Ave, Fort Collins, CO 80524",
    neighbourhood: "North Fort Collins",
    salonLat: 40.6000,
    salonLng: -105.0780,
    homeVisits: true,
    homeVisitRadius: 15,
    homeVisitSurcharge: 20,
    parkingNote: null,
    specialties: ["braids_locs"],
    satisfactionGuarantee: false,
    isFeatured: true,
    avgRating: 4.7,
    reviewCount: 29,
    avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=600&h=450&fit=crop&q=80", category: "braids" },
      { url: "https://images.unsplash.com/photo-1596178060671-7a80dc8059ea?w=600&h=450&fit=crop&q=80", category: "braids" },
      { url: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=600&h=450&fit=crop&q=80", category: "braids" },
      { url: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&h=450&fit=crop&q=80", category: "braids" },
      { url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&h=450&fit=crop&q=80", category: "braids" },
    ],
    services: [
      { templateName: "Braids & locs", price: 130, duration: 120, homeVisit: true },
      { templateName: "Women's haircut", price: 55, duration: 60, homeVisit: true },
      { templateName: "Children's cut", price: 35, duration: 30, homeVisit: true },
    ],
  },
  {
    email: "emma@demo.handpick.com",
    fullName: "Emma Novak",
    phone: "970-555-0505",
    bio: "Fresh from Paul Mitchell. Modern techniques, amazing prices. Your new look starts here.",
    yearsExperience: 1,
    instagramUrl: "https://instagram.com/emmanovakhair",
    salonAddress: "555 S Shields St, Fort Collins, CO 80521",
    neighbourhood: "South Fort Collins",
    salonLat: 40.5500,
    salonLng: -105.0850,
    homeVisits: true,
    homeVisitRadius: 5,
    homeVisitSurcharge: 10,
    parkingNote: null,
    specialties: ["cuts_styling", "extensions"],
    satisfactionGuarantee: false,
    isFeatured: false,
    avgRating: null,
    reviewCount: 0,
    hasNewVerifiedBadge: true,
    avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?w=600&h=450&fit=crop&q=80", category: "cuts" },
    ],
    services: [
      { templateName: "Women's haircut", price: 40, duration: 60, homeVisit: true },
      { templateName: "Men's haircut", price: 25, duration: 30, homeVisit: true },
      { templateName: "Partial highlights", price: 80, duration: 90, homeVisit: false },
      { templateName: "Blowout & style", price: 35, duration: 45, homeVisit: true },
      { templateName: "Full color", price: 85, duration: 90, homeVisit: false },
    ],
  },
  {
    email: "lena@demo.handpick.com",
    fullName: "Lena Dubois",
    phone: "970-555-0606",
    bio: "Bridal & event specialist. Making your big day absolutely perfect.",
    yearsExperience: 10,
    instagramUrl: "https://instagram.com/lenaduboisbridal",
    salonAddress: "888 N College Ave, Fort Collins, CO 80524",
    neighbourhood: "Old Town, Fort Collins",
    salonLat: 40.5870,
    salonLng: -105.0830,
    homeVisits: true,
    homeVisitRadius: 20,
    homeVisitSurcharge: 30,
    parkingNote: "Ring the bell at suite 204",
    specialties: ["cuts_styling", "color"],
    satisfactionGuarantee: true,
    isFeatured: true,
    avgRating: 4.6,
    reviewCount: 21,
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=600&h=450&fit=crop&q=80", category: "events" },
      { url: "https://images.unsplash.com/photo-1596178060671-7a80dc8059ea?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=600&h=450&fit=crop&q=80", category: "color" },
      { url: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&h=450&fit=crop&q=80", category: "events" },
    ],
    services: [
      { templateName: "Women's haircut", price: 80, duration: 60, homeVisit: true },
      { templateName: "Blowout & style", price: 60, duration: 45, homeVisit: true },
      { templateName: "Full highlights", price: 170, duration: 120, homeVisit: false },
      { templateName: "Balayage", price: 210, duration: 150, homeVisit: false },
      { templateName: "Partial highlights", price: 120, duration: 90, homeVisit: false },
    ],
  },
  {
    email: "kai@demo.handpick.com",
    fullName: "Kai Nakamura",
    phone: "970-555-0707",
    bio: "Extensions and transformations. From pixie to waist-length in one session.",
    yearsExperience: 7,
    instagramUrl: "https://instagram.com/kainakamuraext",
    salonAddress: "200 W Prospect Rd, Fort Collins, CO 80526",
    neighbourhood: "Prospect, Fort Collins",
    salonLat: 40.5680,
    salonLng: -105.0810,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: "Street parking available on Prospect",
    specialties: ["extensions"],
    satisfactionGuarantee: true,
    isFeatured: false,
    avgRating: 4.8,
    reviewCount: 33,
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=600&h=450&fit=crop&q=80", category: "other" },
      { url: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=600&h=450&fit=crop&q=80", category: "other" },
      { url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1596178060671-7a80dc8059ea?w=600&h=450&fit=crop&q=80", category: "other" },
      { url: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?w=600&h=450&fit=crop&q=80", category: "other" },
    ],
    services: [
      { templateName: "Women's haircut", price: 70, duration: 60, homeVisit: false },
      { templateName: "Blowout & style", price: 50, duration: 45, homeVisit: false },
      { templateName: "Full highlights", price: 155, duration: 120, homeVisit: false },
      { templateName: "Partial highlights", price: 100, duration: 90, homeVisit: false },
    ],
  },
  {
    email: "derek@demo.handpick.com",
    fullName: "Derek Washington",
    phone: "970-555-0808",
    bio: "Master barber and beard sculptor. Walk in scruffy, walk out sharp.",
    yearsExperience: 9,
    instagramUrl: "https://instagram.com/derekwashbarber",
    salonAddress: "410 E Harmony Rd, Fort Collins, CO 80525",
    neighbourhood: "Harmony, Fort Collins",
    salonLat: 40.5250,
    salonLng: -105.0550,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: "Large parking lot in front",
    specialties: ["beard_grooming", "cuts_styling"],
    satisfactionGuarantee: false,
    isFeatured: false,
    avgRating: 4.7,
    reviewCount: 41,
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&q=80",
    portfolioPhotos: [
      { url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?w=600&h=450&fit=crop&q=80", category: "cuts" },
      { url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=600&h=450&fit=crop&q=80", category: "cuts" },
    ],
    services: [
      { templateName: "Men's haircut", price: 40, duration: 30, homeVisit: false },
      { templateName: "Beard trim", price: 25, duration: 20, homeVisit: false },
      { templateName: "Children's cut", price: 28, duration: 30, homeVisit: false },
      { templateName: "Blowout & style", price: 45, duration: 45, homeVisit: false },
    ],
  },
];

const CUSTOMERS = [
  { email: "sarah@demo.handpick.com", fullName: "Sarah Mitchell", phone: "970-555-1001" },
  { email: "david@demo.handpick.com", fullName: "David Kim", phone: "970-555-1002" },
  { email: "rachel@demo.handpick.com", fullName: "Rachel Adams", phone: "970-555-1003" },
];

const REVIEW_TEXTS = [
  "Absolutely stunning color work. Sofia is a true artist with balayage.",
  "Best haircut I have ever had. Marcus is incredibly precise.",
  "My curls have never looked this good. Ava totally gets curly hair.",
  "Jordan did the most beautiful braids. Worth every minute.",
  "Perfect blowout for my friend's wedding. Looked amazing all night.",
  "The highlights look so natural. Everyone asks if it is my real color.",
  "Great experience from start to finish. Will definitely be back.",
  "So patient and talented. Really listened to what I wanted.",
  "Color correction saved my hair after a salon disaster. Thank you!",
  "Quick, clean cut. Exactly what I asked for every single time.",
  "My daughter loved her first haircut here. So gentle and patient.",
  "Professional, on time, and the result was exactly right.",
  "Lena made me feel like a bride even at a trial run. Incredible.",
  "Sharp fade, clean lines. Marcus is the real deal.",
  "Extensions look completely natural. Nobody can tell. Amazing work.",
  "Derek gives the best beard trim in Fort Collins. Period.",
  "Ava understands curl patterns better than anyone I have been to.",
  "The balayage transition is flawless. Sofia is gifted.",
  "Jordan took his time with my locs and they came out perfect.",
  "Great value for the quality. Will recommend to everyone I know.",
  null,
  null,
  null,
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-") + "-fc";
}

function getDateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split("T")[0];
}

const bookingSlotCounters = new Map<string, number>();

function getBookingRange(providerId: string, dateStr: string, durationMins: number) {
  const key = `${providerId}:${dateStr}`;
  const slotIndex = bookingSlotCounters.get(key) ?? 0;
  bookingSlotCounters.set(key, slotIndex + 1);

  const startsAt = new Date(`${dateStr}T16:00:00.000Z`);
  startsAt.setUTCMinutes(startsAt.getUTCMinutes() + slotIndex * 120);
  const endsAt = new Date(startsAt.getTime() + durationMins * 60_000);
  return {
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
  };
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Cleanup ─────────────────────────────────────────────────────────────────

async function deleteAllData() {
  console.log("Deleting existing data (preserving admin)...\n");

  // Delete in foreign key order
  const tables = [
    "notifications",
    "admin_actions",
    "ratings",
    "bookings",
    "provider_schedule_exceptions",
    "provider_weekly_hours",
    "pricing_rules",
    "provider_services",
    "portfolio_photos",
    "provider_specialties",
    "badges",
    "providers",
  ];

  for (const table of tables) {
    const { error } = await supabase.from(table).delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      console.log(`  Warning deleting ${table}: ${error.message}`);
    } else {
      console.log(`  Cleared ${table}`);
    }
  }

  // Delete non-admin users
  const { data: nonAdminUsers } = await supabase
    .from("users")
    .select("id, email")
    .neq("email", ADMIN_EMAIL);

  if (nonAdminUsers && nonAdminUsers.length > 0) {
    for (const user of nonAdminUsers) {
      // Delete from users table first
      await supabase.from("users").delete().eq("id", user.id);
      // Delete from auth.users
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      if (error) {
        console.log(`  Warning deleting auth user ${user.email}: ${error.message}`);
      }
    }
    console.log(`  Cleared ${nonAdminUsers.length} non-admin users from users + auth.users`);
  } else {
    console.log("  No non-admin users to delete");
  }

  console.log("");
}

// ─── Seed ────────────────────────────────────────────────────────────────────

async function seed() {
  console.log("=== Handpick Premium Seed Script ===\n");

  // Step 0: Clean slate
  await deleteAllData();

  // Step 1: Get service templates
  const { data: templates } = await supabase
    .from("service_templates")
    .select("id, name");

  if (!templates || templates.length === 0) {
    console.error("No service templates found. Run the schema migration first.");
    process.exit(1);
  }

  const templateMap = new Map(templates.map((t) => [t.name, t.id]));
  console.log(`Found ${templates.length} service templates.\n`);

  // Step 2: Create customers
  console.log("Creating customers...");
  const customerIds: string[] = [];

  for (const c of CUSTOMERS) {
    const { data: auth, error: authError } = await supabase.auth.admin.createUser({
      email: c.email,
      password: PASSWORD,
      email_confirm: true,
    });

    if (authError || !auth?.user) {
      console.log(`  Warning: Could not create auth user ${c.email}: ${authError?.message}`);
      // Try to find existing
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .eq("email", c.email)
        .single();
      if (existing) customerIds.push(existing.id);
      continue;
    }

    await supabase.from("users").insert({
      id: auth.user.id,
      email: c.email,
      full_name: c.fullName,
      phone: c.phone,
      role: "customer",
    });

    customerIds.push(auth.user.id);
    console.log(`  + ${c.fullName} (${c.email})`);
  }

  // Step 3: Create providers
  console.log("\nCreating providers...");
  const providerRecords: { id: string; userId: string; data: ProviderSeed }[] = [];

  for (const p of PROVIDERS) {
    const { data: auth, error: authError } = await supabase.auth.admin.createUser({
      email: p.email,
      password: PASSWORD,
      email_confirm: true,
    });

    if (authError || !auth?.user) {
      console.log(`  Warning: Could not create auth user ${p.email}: ${authError?.message}`);
      continue;
    }

    // Insert into users table
    await supabase.from("users").insert({
      id: auth.user.id,
      email: p.email,
      full_name: p.fullName,
      phone: p.phone,
      role: "provider",
      avatar_url: p.avatarUrl,
    });

    // Insert provider profile
    const slug = generateSlug(p.fullName);
    const { data: provider, error: provError } = await supabase
      .from("providers")
      .insert({
        user_id: auth.user.id,
        slug,
        bio: p.bio,
        years_experience: p.yearsExperience,
        instagram_url: p.instagramUrl,
        status: "approved",
        salon_address_full: p.salonAddress,
        salon_neighbourhood: p.neighbourhood,
        salon_lat: p.salonLat,
        salon_lng: p.salonLng,
        home_visits_enabled: p.homeVisits,
        home_visit_radius_miles: p.homeVisitRadius,
        home_visit_surcharge: p.homeVisitSurcharge,
        parking_note: p.parkingNote,
        satisfaction_guarantee_active: p.satisfactionGuarantee,
        satisfaction_guarantee_approved_at: p.satisfactionGuarantee
          ? new Date().toISOString()
          : null,
        avg_rating: p.avgRating,
        review_count: p.reviewCount,
        is_featured: p.isFeatured,
      })
      .select("id")
      .single();

    if (provError || !provider) {
      console.log(`  Failed to create provider ${p.fullName}: ${provError?.message}`);
      continue;
    }

    providerRecords.push({ id: provider.id, userId: auth.user.id, data: p });

    // Specialties
    await supabase.from("provider_specialties").insert(
      p.specialties.map((s) => ({ provider_id: provider.id, specialty: s }))
    );

    // Portfolio photos
    await supabase.from("portfolio_photos").insert(
      p.portfolioPhotos.map((photo, idx) => ({
        provider_id: provider.id,
        storage_url: photo.url,
        category: photo.category,
        sort_order: idx,
      }))
    );

    // Services
    for (const svc of p.services) {
      const templateId = templateMap.get(svc.templateName);
      await supabase.from("provider_services").insert({
        provider_id: provider.id,
        template_id: templateId ?? null,
        custom_name: svc.templateName,
        price: svc.price,
        duration_mins: svc.duration,
        home_visit_available: svc.homeVisit,
        is_active: true,
      });
    }

    await supabase.from("provider_weekly_hours").insert(
      [1, 2, 3, 4, 5].map((dayOfWeek) => ({
        provider_id: provider.id,
        day_of_week: dayOfWeek,
        shift_index: 0,
        open_at: "10:00",
        close_at: "18:00",
        pricing_rule_id: null,
      }))
    );

    // Badges
    if (p.satisfactionGuarantee) {
      await supabase.from("badges").insert({
        provider_id: provider.id,
        badge_type: "satisfaction_guarantee",
        status: "active",
      });
    }

    if (p.hasNewVerifiedBadge || p.reviewCount < 10) {
      await supabase.from("badges").insert({
        provider_id: provider.id,
        badge_type: "new_verified",
        status: "active",
      });
    }

    console.log(
      `  + ${p.fullName} (${p.email}) — ${p.services.length} services, 5 photos, weekly hours`
    );
  }

  // Step 4: Create bookings and ratings
  console.log("\nCreating bookings and ratings...");

  if (customerIds.length === 0 || providerRecords.length === 0) {
    console.log("  Skipping — no customers or providers available");
  } else {
    // Only create bookings/ratings for providers that have reviews
    const providersWithReviews = providerRecords.filter((pr) => pr.data.reviewCount > 0);
    let bookingCount = 0;
    let ratingCount = 0;

    for (const pr of providersWithReviews) {
      // Get this provider's services
      const { data: services } = await supabase
        .from("provider_services")
        .select("id, price, custom_name, duration_mins")
        .eq("provider_id", pr.id);

      if (!services || services.length === 0) continue;

      // Create a mix of completed (with ratings), confirmed, and pending bookings
      // Number of completed bookings proportional to review count (but capped)
      const completedCount = Math.min(pr.data.reviewCount, 8);
      const confirmedCount = randomInt(1, 2);
      const pendingCount = randomInt(0, 1);

      // Completed bookings (past dates, with ratings)
      for (let i = 0; i < completedCount; i++) {
        const customerId = customerIds[i % customerIds.length];
        const service = services[i % services.length];
        const daysAgo = randomInt(3, 60);
        const bookingDate = getDateStr(-daysAgo);

        const isHomeVisit =
          pr.data.homeVisits && Math.random() < 0.3;
        const surcharge = isHomeVisit ? (pr.data.homeVisitSurcharge ?? 0) : 0;

        const { data: booking } = await supabase
          .from("bookings")
          .insert({
            customer_id: customerId,
            provider_id: pr.id,
            service_id: service.id,
            ...getBookingRange(pr.id, bookingDate, Number(service.duration_mins ?? 60)),
            service_type: isHomeVisit ? "home_visit" : "salon_visit",
            agreed_price: service.price,
            base_price: service.price,
            adjusted_price: service.price,
            home_visit_surcharge: surcharge,
            status: "completed",
            pending_expires_at: null,
          })
          .select("id")
          .single();

        if (booking) {
          bookingCount++;
          // Add rating
          const stars = Math.random() < 0.7 ? 5 : Math.random() < 0.8 ? 4 : 3;
          const reviewText = pickRandom(REVIEW_TEXTS);

          await supabase.from("ratings").insert({
            booking_id: booking.id,
            customer_id: customerId,
            provider_id: pr.id,
            stars,
            review_text: reviewText,
            is_visible: true,
          });
          ratingCount++;
        }
      }

      // Confirmed bookings (future dates)
      for (let i = 0; i < confirmedCount; i++) {
        const customerId = customerIds[(completedCount + i) % customerIds.length];
        const service = services[i % services.length];
        const daysAhead = randomInt(2, 14);
        const bookingDate = getDateStr(daysAhead);

        const { data: booking } = await supabase
          .from("bookings")
          .insert({
            customer_id: customerId,
            provider_id: pr.id,
            service_id: service.id,
            ...getBookingRange(pr.id, bookingDate, Number(service.duration_mins ?? 60)),
            service_type: "salon_visit",
            agreed_price: service.price,
            base_price: service.price,
            adjusted_price: service.price,
            home_visit_surcharge: 0,
            status: "confirmed",
            pending_expires_at: null,
          })
          .select("id")
          .single();

        if (booking) bookingCount++;
      }

      // Pending bookings
      for (let i = 0; i < pendingCount; i++) {
        const customerId = customerIds[(completedCount + confirmedCount + i) % customerIds.length];
        const service = services[0];
        const daysAhead = randomInt(3, 10);
        const bookingDate = getDateStr(daysAhead);

        const { data: booking } = await supabase
          .from("bookings")
          .insert({
            customer_id: customerId,
            provider_id: pr.id,
            service_id: service.id,
            ...getBookingRange(pr.id, bookingDate, Number(service.duration_mins ?? 60)),
            service_type: "salon_visit",
            agreed_price: service.price,
            base_price: service.price,
            adjusted_price: service.price,
            home_visit_surcharge: 0,
            status: "pending",
            pending_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          })
          .select("id")
          .single();

        if (booking) bookingCount++;
      }
    }

    console.log(`  Created ${bookingCount} bookings and ${ratingCount} ratings`);
  }

  // Done!
  console.log("\n=== Seed complete! ===\n");

  console.log("=====================================================");
  console.log("                LOGIN CREDENTIALS                    ");
  console.log("=====================================================");
  console.log("");
  console.log("  ADMIN");
  console.log("  -----");
  console.log("  Email:    admin@handpick.com");
  console.log("  Password: Test1234!");
  console.log("");
  console.log("  PROVIDERS (all password: Test1234!)");
  console.log("  ------------------------------------------");
  for (const p of PROVIDERS) {
    const slug = generateSlug(p.fullName);
    console.log(`  ${p.fullName.padEnd(22)} ${p.email.padEnd(35)} /providers/${slug}`);
  }
  console.log("");
  console.log("  CUSTOMERS (all password: Test1234!)");
  console.log("  ------------------------------------------");
  for (const c of CUSTOMERS) {
    console.log(`  ${c.fullName.padEnd(22)} ${c.email}`);
  }
  console.log("");
  console.log("=====================================================");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
