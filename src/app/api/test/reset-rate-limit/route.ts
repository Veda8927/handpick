import { NextResponse } from "next/server";
import { resetAllRateLimits } from "@/lib/rate-limit";

/**
 * TEST-ONLY endpoint. Resets the in-memory rate limiter between test runs.
 * Disabled in production. Requires TEST_SECRET env var + Bearer token auth.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" || !process.env.TEST_SECRET) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.TEST_SECRET}`) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  resetAllRateLimits();
  return NextResponse.json({ ok: true });
}
