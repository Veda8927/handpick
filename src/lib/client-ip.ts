import { headers } from "next/headers";

/**
 * Get client IP from request headers.
 * NOTE: Relies on reverse proxy headers (x-forwarded-for, x-real-ip, cf-connecting-ip).
 * These are trustworthy on Vercel/Cloudflare but spoofable if deployed without a trusted proxy.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    "unknown"
  );
}
