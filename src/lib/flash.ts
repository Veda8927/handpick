import { cookies } from "next/headers";

const COOKIE_NAME = "handpick_flash";
const MAX_AGE_SECONDS = 30;

export interface FlashPayload {
  error?: string;
  message?: string;
}

/**
 * Write a short-lived flash cookie that the next request can read.
 * Must be called from a Server Action, Route Handler, or middleware —
 * Next.js does not allow mutating cookies from a plain Server Component.
 */
export async function setFlash(payload: FlashPayload): Promise<void> {
  if (!payload.error && !payload.message) return;
  const store = await cookies();
  store.set({
    name: COOKIE_NAME,
    value: JSON.stringify(payload),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/**
 * Read (and clear) the flash cookie. Safe to call from Server Components —
 * on read we attempt to delete the cookie, but Next.js only allows the delete
 * from an action/handler context. When called from a Server Component the
 * cookie quietly expires after ~30 seconds either way.
 */
export async function readFlash(): Promise<FlashPayload | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as FlashPayload;

    // Best-effort clear. In a plain Server Component this throws silently
    // and the cookie simply expires via maxAge.
    try {
      store.delete(COOKIE_NAME);
    } catch {
      // Ignore: Server Components cannot mutate cookies.
    }

    return parsed;
  } catch {
    return null;
  }
}
