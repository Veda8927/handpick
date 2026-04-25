import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
config({ path: ".env.local" });

(async () => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data } = await admin
    .from("users")
    .select("email, deactivated_at, deactivation_reason, marked_for_deletion_at")
    .like("email", "%@handpick.test")
    .not("deactivated_at", "is", null)
    .limit(10);

  console.log("Deactivated test users:", data);
})();
