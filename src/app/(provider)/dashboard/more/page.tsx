import { redirect } from "next/navigation";
import Link from "next/link";
import { User, Star, DollarSign, LogOut, ChevronRight } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { signOut } from "@/app/(auth)/actions";
import { getProviderHomePath } from "@/lib/provider-flow";

export const metadata = { title: "More" };

interface MoreItem {
  href?: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: "signout";
}

const ITEMS: MoreItem[] = [
  {
    href: "/dashboard/profile",
    label: "Profile",
    description: "Bio, photos, and where you work",
    icon: User,
  },
  {
    href: "/dashboard/reviews",
    label: "Reviews",
    description: "Ratings and replies from past clients",
    icon: Star,
  },
  {
    href: "/dashboard/earnings",
    label: "Earnings",
    description: "What you've made. Handpick takes 0%.",
    icon: DollarSign,
  },
];

export default async function MorePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: provider } = await adminDb
    .from("providers")
    .select("status")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");
  if (provider.status !== "approved") redirect(getProviderHomePath(provider.status));

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
        More
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Everything else that doesn&apos;t fit in the main tabs.
      </p>

      <ul className="mt-5 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <Link
                href={item.href ?? "#"}
                className="flex min-h-[64px] items-center gap-4 px-4 py-3 hover:bg-gray-50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50">
                  <Icon className="h-4 w-4 text-gray-900/60" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-gray-900">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-gray-500">
                    {item.description}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
            </li>
          );
        })}
      </ul>

      <form action={signOut} className="mt-5">
        <button
          type="submit"
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-500 hover:border-gray-900 hover:text-gray-900"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </form>
    </div>
  );
}
