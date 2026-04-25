import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { headers } from "next/headers";

const CATEGORY_REQUEST_LIMIT = { name: "category_request", max: 5, windowMs: 60 * 60 * 1000 };

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rl = await rateLimit(ip, CATEGORY_REQUEST_LIMIT);
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }

    const body = await request.json();
    const { name, fullName, email, phone, notes } = body;

    if (!name || !email) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }

    const adminDb = createAdminClient();

    await adminDb.from("category_requests").insert({
      requested_name: name,
      notes: [
        fullName ? `Name: ${fullName}` : "",
        email ? `Email: ${email}` : "",
        phone ? `Phone: ${phone}` : "",
        notes,
      ]
        .filter(Boolean)
        .join("\n"),
      status: "pending",
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to submit request" }, { status: 500 });
  }
}
