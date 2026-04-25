import { readFlash } from "@/lib/flash";
import SignupFormClient from "./signup-form-client";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const flash = await readFlash();
  return (
    <SignupFormClient
      initialError={flash?.error ?? null}
      initialMessage={flash?.message ?? null}
    />
  );
}
