"use server";

import { redirect } from "next/navigation";
import { submitProviderForReview } from "../actions";

// Thin wrapper so a `<form action={...}>` gets a void-returning action.
// The underlying submitProviderForReview returns { error?: string }; we
// surface any error via the ?error= query param and redirect back.
export async function submitFromGetStarted(): Promise<void> {
  const result = await submitProviderForReview();
  if (result && "error" in result && result.error) {
    redirect(`/dashboard/get-started?error=${encodeURIComponent(result.error)}`);
  }
  redirect("/application-status");
}
