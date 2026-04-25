import { readFlash } from "@/lib/flash";
import AdminLoginFormClient from "./login-form-client";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const flash = await readFlash();
  return <AdminLoginFormClient initialError={flash?.error ?? null} />;
}
