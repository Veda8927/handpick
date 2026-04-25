import { createTokenHandler } from "@21st-sdk/nextjs/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { NextResponse } from "next/server";
import { AUTH_LIMITS, rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";

const handler = createTokenHandler({
  apiKey: process.env.API_KEY_21ST!,
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const ip = await getClientIp();
  const rl = await rateLimit(`sdk_token|${user.id}|${ip}`, AUTH_LIMITS.sdkToken);
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many token requests" }, { status: 429 });
  }
  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return handler(request);
}
