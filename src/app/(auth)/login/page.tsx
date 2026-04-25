import { readFlash } from "@/lib/flash";
import LoginFormClient from "./login-form-client";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const flash = await readFlash();
  return (
    <LoginFormClient
      initialError={flash?.error ?? null}
      initialMessage={flash?.message ?? null}
    />
  );
}
