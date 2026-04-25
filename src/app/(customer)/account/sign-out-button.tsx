"use client";

import { LogOut } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function SignOutButton() {
  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#1a2332]/30 transition-colors hover:bg-red-50 hover:text-red-500"
      aria-label="Sign out"
    >
      <LogOut className="h-[18px] w-[18px]" />
    </button>
  );
}
