/**
 * Demo data seed script for Handpick
 * Run: npx tsx scripts/seed-demo.ts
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

interface DemoProvider {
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
  services: { templateName: string; price: number; duration: number; homeVisit: boolean }[];
  avgRating: number | null;
  reviewCount: number;
}

const PROVIDERS: DemoProvider[] = [
  {
    email: "alex.johnson@demo.com",
    fullName: "Alex Johnson",
    phone: "970-555-0101",
    bio: "Color specialist in Old Town. 8 years transforming hair into art. Balayage is my passion.",
    yearsExperience: 8,
    instagramUrl: "https://instagram.com/alexjohnsonhair",
    salonAddress: "123 S College Ave, Fort Collins, CO 80524",
    neighbourhood: "Old Town, Fort Collins",
    salonLat: 40.5853,
    salonLng: -105.0844,
    homeVisits: true,
    homeVisitRadius: 10,
    homeVisitSurcharge: 15,
    parkingNote: "Free street parking on Mason St, entrance through the alley",
    specialties: ["color", "cuts_styling"],
    satisfactionGuarantee: true,
    isFeatured: true,
    services: [
      { templateName: "Women's haircut", price: 65, duration: 60, homeVisit: true },
      { templateName: "Balayage", price: 185, duration: 150, homeVisit: false },
      { templateName: "Full highlights", price: 140, duration: 120, homeVisit: false },
      { templateName: "Full color", price: 110, duration: 90, homeVisit: false },
      { templateName: "Blowout & style", price: 45, duration: 45, homeVisit: true },
    ],
    avgRating: 4.8,
    reviewCount: 23,
  },
  {
    email: "maria.garcia@demo.com",
    fullName: "Maria Garcia",
    phone: "970-555-0202",
    bio: "Curly hair expert. I believe every curl pattern is unique and deserves a custom approach.",
    yearsExperience: 5,
    instagramUrl: "https://instagram.com/mariagcurls",
    salonAddress: "456 E Mountain Ave, Fort Collins, CO 80524",
    neighbourhood: "Midtown, Fort Collins",
    salonLat: 40.5750,
    salonLng: -105.0750,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: "Parking lot behind the building",
    specialties: ["curly_textured", "cuts_styling", "color"],
    satisfactionGuarantee: true,
    isFeatured: true,
    services: [
      { templateName: "Women's haircut", price: 55, duration: 60, homeVisit: false },
      { templateName: "Men's haircut", price: 35, duration: 30, homeVisit: false },
      { templateName: "Color correction", price: 220, duration: 180, homeVisit: false },
      { templateName: "Full color", price: 95, duration: 90, homeVisit: false },
    ],
    avgRating: 4.9,
    reviewCount: 31,
  },
  {
    email: "jordan.taylor@demo.com",
    fullName: "Jordan Taylor",
    phone: "970-555-0303",
    bio: "Braids, locs, and protective styles. Bringing 12 years of experience to Fort Collins.",
    yearsExperience: 12,
    instagramUrl: "https://instagram.com/jordantbraids",
    salonAddress: "789 W Laurel St, Fort Collins, CO 80521",
    neighbourhood: "Campus West, Fort Collins",
    salonLat: 40.5730,
    salonLng: -105.0950,
    homeVisits: true,
    homeVisitRadius: 15,
    homeVisitSurcharge: 20,
    parkingNote: null,
    specialties: ["braids_locs", "extensions", "curly_textured"],
    satisfactionGuarantee: false,
    isFeatured: true,
    services: [
      { templateName: "Braids & locs", price: 120, duration: 120, homeVisit: true },
      { templateName: "Women's haircut", price: 50, duration: 60, homeVisit: true },
      { templateName: "Children's cut", price: 30, duration: 30, homeVisit: true },
    ],
    avgRating: 4.7,
    reviewCount: 15,
  },
  {
    email: "sam.patel@demo.com",
    fullName: "Sam Patel",
    phone: "970-555-0404",
    bio: "Clean cuts, sharp fades. Specializing in men's grooming and beard work.",
    yearsExperience: 3,
    instagramUrl: null,
    salonAddress: "321 E Harmony Rd, Fort Collins, CO 80525",
    neighbourhood: "Harmony, Fort Collins",
    salonLat: 40.5250,
    salonLng: -105.0550,
    homeVisits: false,
    homeVisitRadius: null,
    homeVisitSurcharge: null,
    parkingNote: "Large parking lot in front",
    specialties: ["cuts_styling", "beard_grooming"],
    satisfactionGuarantee: false,
    isFeatured: false,
    services: [
      { templateName: "Men's haircut", price: 30, duration: 30, homeVisit: false },
      { templateName: "Beard trim", price: 15, duration: 20, homeVisit: false },
      { templateName: "Children's cut", price: 22, duration: 30, homeVisit: false },
    ],
    avgRating: 4.5,
    reviewCount: 8,
  },
  {
    email: "emma.chen@demo.com",
    fullName: "Emma Chen",
    phone: "970-555-0505",
    bio: "Just graduated from Paul Mitchell. Fresh perspective, modern techniques, amazing prices.",
    yearsExperience: 1,
    instagramUrl: "https://instagram.com/emmachencuts",
    salonAddress: "555 S Shields St, Fort Collins, CO 80521",
    neighbourhood: "South Fort Collins",
    salonLat: 40.5500,
    salonLng: -105.0850,
    homeVisits: true,
    homeVisitRadius: 5,
    homeVisitSurcharge: 10,
    parkingNote: null,
    specialties: ["cuts_styling", "color", "extensions"],
    satisfactionGuarantee: false,
    isFeatured: false,
    services: [
      { templateName: "Women's haircut", price: 40, duration: 60, homeVisit: true },
      { templateName: "Men's haircut", price: 25, duration: 30, homeVisit: true },
      { templateName: "Partial highlights", price: 75, duration: 90, homeVisit: false },
      { templateName: "Blowout & style", price: 35, duration: 45, homeVisit: true },
      { templateName: "Full color", price: 80, duration: 90, homeVisit: false },
    ],
    avgRating: null,
    reviewCount: 0,
  },
  {
    email: "lena.ross@demo.com",
    fullName: "Lena Ross",
    phone: "970-555-0606",
    bio: "Event and bridal specialist. Making your big day absolutely perfect.",
    yearsExperience: 10,
    instagramUrl: "https://instagram.com/lenarossbridal",
    salonAddress: "888 N College Ave, Fort Collins, CO 80524",
    neighbourhood: "North Fort Collins",
    salonLat: 40.6000,
    salonLng: -105.0780,
    homeVisits: true,
    homeVisitRadius: 20,
    homeVisitSurcharge: 25,
    parkingNote: "Ring the bell at suite 204",
    specialties: ["cuts_styling", "color", "extensions"],
    satisfactionGuarantee: true,
    isFeatured: true,
    services: [
      { templateName: "Women's haircut", price: 75, duration: 60, homeVisit: true },
      { templateName: "Blowout & style", price: 55, duration: 45, homeVisit: true },
      { templateName: "Full highlights", price: 160, duration: 120, homeVisit: false },
      { templateName: "Balayage", price: 200, duration: 150, homeVisit: false },
      { templateName: "Partial highlights", price: 110, duration: 90, homeVisit: false },
    ],
    avgRating: 4.6,
    reviewCount: 19,
  },
];

const CUSTOMERS = [
  { email: "customer1@demo.com", fullName: "Sarah Mitchell", phone: "970-555-1001" },
  { email: "customer2@demo.com", fullName: "David Kim", phone: "970-555-1002" },
  { email: "customer3@demo.com", fullName: "Rachel Adams", phone: "970-555-1003" },
];

const REVIEW_TEXTS = [
  "Amazing experience! Alex really understood what I wanted.",
  "Best balayage I've ever had. Worth every penny.",
  "So happy with my curls! Maria really knows curly hair.",
  "Quick, clean cut. Exactly what I asked for.",
  "Jordan is incredible with braids. My locs look perfect.",
  "Great first experience. Will definitely come back.",
  "The color correction saved my hair. Thank you!",
  "Perfect blowout for my friend's wedding.",
  "Sam gives the sharpest fades in town.",
  "Love the highlights! So natural looking.",
  "Really patient with my daughter's first haircut.",
  "Professional, on time, and the result was exactly right.",
  null, // Some reviews are rating-only
  null,
  "Lena made me feel like a bride even at a trial run.",
];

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

async function seed() {
  console.log("🌱 Seeding demo data...\n");

  // Get service templates
  const { data: templates } = await supabase
    .from("service_templates")
    .select("id, name");

  if (!templates || templates.length === 0) {
    console.error("No service templates found. Run the schema first.");
    return;
  }

  const templateMap = new Map(templates.map((t) => [t.name, t.id]));

  // ── Create customers ──
  console.log("Creating customers...");
  const customerIds: string[] = [];
  for (const c of CUSTOMERS) {
    const { data: auth } = await supabase.auth.admin.createUser({
      email: c.email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (!auth?.user) {
      console.log(`  ⚠ Skipping ${c.email} (may already exist)`);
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
    console.log(`  ✓ ${c.fullName} (${c.email})`);
  }

  // ── Create providers ──
  console.log("\nCreating providers...");
  const providerRecords: { id: string; userId: string; demo: DemoProvider }[] = [];

  for (const p of PROVIDERS) {
    const { data: auth } = await supabase.auth.admin.createUser({
      email: p.email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (!auth?.user) {
      console.log(`  ⚠ Skipping ${p.email} (may already exist)`);
      continue;
    }

    await supabase.from("users").insert({
      id: auth.user.id,
      email: p.email,
      full_name: p.fullName,
      phone: p.phone,
      role: "provider",
    });

    const slug = generateSlug(p.fullName);
    const { data: provider } = await supabase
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

    if (!provider) {
      console.log(`  ✗ Failed to create provider for ${p.email}`);
      continue;
    }

    providerRecords.push({ id: provider.id, userId: auth.user.id, demo: p });

    // Specialties
    await supabase.from("provider_specialties").insert(
      p.specialties.map((s) => ({ provider_id: provider.id, specialty: s }))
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
    if (p.reviewCount < 10) {
      await supabase.from("badges").insert({
        provider_id: provider.id,
        badge_type: "new_verified",
        status: "active",
      });
    }

    console.log(
      `  ✓ ${p.fullName} (${p.email}) — ${p.services.length} services, weekly hours`
    );
  }

  // ── Create bookings ──
  console.log("\nCreating bookings...");
  if (customerIds.length > 0 && providerRecords.length > 0) {
    const bookingStatuses = [
      "pending",
      "confirmed",
      "completed",
      "completed",
      "completed",
      "auto_cancelled",
      "confirmed",
      "completed",
    ];

    for (let i = 0; i < bookingStatuses.length; i++) {
      const customer = customerIds[i % customerIds.length];
      const pRecord = providerRecords[i % providerRecords.length];
      const status = bookingStatuses[i];

      // Get a service for this provider
      const { data: services } = await supabase
        .from("provider_services")
        .select("id, price, duration_mins")
        .eq("provider_id", pRecord.id)
        .limit(1);

      if (!services || services.length === 0) continue;

      const bookingDate = getDateStr(status === "completed" ? -(i + 1) * 3 : i + 2);

      const { data: booking } = await supabase
        .from("bookings")
        .insert({
          customer_id: customer,
          provider_id: pRecord.id,
          service_id: services[0].id,
          ...getBookingRange(pRecord.id, bookingDate, Number(services[0].duration_mins ?? 60)),
          service_type: "salon_visit",
          agreed_price: services[0].price,
          base_price: services[0].price,
          adjusted_price: services[0].price,
          home_visit_surcharge: 0,
          status,
          pending_expires_at:
            status === "pending"
              ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
              : null,
        })
        .select("id")
        .single();

      if (booking && status === "completed") {
        // Add a rating
        const stars = Math.floor(Math.random() * 2) + 4; // 4 or 5
        const reviewText = REVIEW_TEXTS[i % REVIEW_TEXTS.length];
        await supabase.from("ratings").insert({
          booking_id: booking.id,
          customer_id: customer,
          provider_id: pRecord.id,
          stars,
          review_text: reviewText,
          is_visible: true,
        });
      }

      console.log(
        `  ✓ Booking: ${CUSTOMERS[i % CUSTOMERS.length]?.fullName ?? "Customer"} → ${pRecord.demo.fullName} (${status})`
      );
    }
  }

  console.log("\n✅ Demo data seeded successfully!\n");
  console.log("═══════════════════════════════════════════════════");
  console.log("                  LOGIN CREDENTIALS                ");
  console.log("═══════════════════════════════════════════════════");
  console.log("");
  console.log("  ADMIN");
  console.log("  ─────");
  console.log("  Email:    admin@handpick.com");
  console.log("  Password: Test1234!");
  console.log("");
  console.log("  PROVIDERS (all password: Test1234!)");
  console.log("  ──────────────────────────────────────");
  for (const p of PROVIDERS) {
    console.log(`  ${p.fullName.padEnd(20)} ${p.email}`);
  }
  console.log("");
  console.log("  CUSTOMERS (all password: Test1234!)");
  console.log("  ──────────────────────────────────────");
  for (const c of CUSTOMERS) {
    console.log(`  ${c.fullName.padEnd(20)} ${c.email}`);
  }
  console.log("");
  console.log("  PROVIDER PROFILE URLS");
  console.log("  ──────────────────────────────────────");
  for (const p of PROVIDERS) {
    console.log(`  /providers/${generateSlug(p.fullName)}`);
  }
  console.log("");
  console.log("═══════════════════════════════════════════════════");
}

seed().catch(console.error);
