import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentType } from "react";
import { Check, AlertCircle, ArrowRight, ListChecks, Clock } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { submitFromGetStarted } from "./actions";

export const metadata = { title: "Get started" };

interface Task {
  key: string;
  title: string;
  description: string;
  href: string;
  done: boolean;
  icon: ComponentType<{ className?: string }>;
}

export default async function GetStartedPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const adminDb = createAdminClient();
  const { data: provider } = await adminDb
    .from("providers")
    .select("id, status, users(full_name)")
    .eq("user_id", user.id)
    .single();

  if (!provider) redirect("/join");

  // If already approved (or further), there's nothing to do here.
  if (provider.status === "approved" || provider.status === "pending") {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
          You&apos;re all set
        </h1>
        <p className="text-sm text-gray-500">
          {provider.status === "approved"
            ? "Your profile is live. Head to Home to see what's happening."
            : "We're reviewing your profile. You'll get an email once we're done."}
        </p>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[48px] items-center rounded-xl bg-gray-900 px-4 text-sm font-medium text-white"
        >
          Go to Home
        </Link>
      </div>
    );
  }

  const [{ count: serviceCount }, { count: weeklyHoursCount }] = await Promise.all([
    adminDb
      .from("provider_services")
      .select("id", { count: "exact", head: true })
      .eq("provider_id", provider.id)
      .eq("is_active", true),
    adminDb.from("provider_weekly_hours").select("provider_id", { count: "exact", head: true }).eq("provider_id", provider.id),
  ]);

  const tasks: Task[] = [
    {
      key: "menu",
      title: "Add your services",
      description: "What you offer, with price and duration.",
      href: "/dashboard/services",
      done: (serviceCount ?? 0) >= 1,
      icon: ListChecks,
    },
    {
      key: "availability",
      title: "Set your availability",
      description: "When you're open to take bookings.",
      href: "/dashboard/availability",
      done: (weeklyHoursCount ?? 0) >= 1,
      icon: Clock,
    },
  ];

  const doneCount = tasks.filter((t) => t.done).length;
  const allDone = doneCount === tasks.length;
  const firstName = (provider.users as unknown as { full_name: string } | null)?.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
          Get started
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {provider.status === "needs_revision"
            ? "We need a few updates before you go live."
            : `Hi ${firstName} — finish these 2 steps and we'll review your profile.`}
        </p>
        <Link
          href="/"
          className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-500 transition-colors hover:border-gray-900 hover:text-gray-900"
        >
          Finish later
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900">
            {doneCount} of {tasks.length} done
          </span>
          <span className="text-xs text-gray-400">
            {Math.round((doneCount / tasks.length) * 100)}%
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full bg-gray-900 transition-all"
            style={{ width: `${(doneCount / tasks.length) * 100}%` }}
          />
        </div>
      </div>

      {params.error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{params.error}</p>
        </div>
      )}

      <ul className="space-y-3">
        {tasks.map((task) => {
          const Icon = task.icon;
          return (
            <li key={task.key}>
              <Link
                href={task.href}
                className="flex min-h-[76px] items-center gap-4 rounded-xl border border-gray-200 bg-white px-4 py-3 transition hover:border-gray-900"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    task.done ? "bg-emerald-50 text-emerald-600" : "bg-gray-50 text-gray-900/60"
                  }`}
                >
                  {task.done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-medium text-gray-900">{task.title}</p>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {task.description}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-gray-400" />
              </Link>
            </li>
          );
        })}
      </ul>

      <form action={submitFromGetStarted}>
        <button
          type="submit"
          disabled={!allDone}
          className="flex min-h-[56px] w-full items-center justify-center rounded-xl bg-gray-900 text-base font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-[#C4CBD3]"
        >
          {allDone ? "Send for review" : `Finish ${tasks.length - doneCount} more to submit`}
        </button>
      </form>
      {!allDone && (
        <p className="text-center text-xs text-gray-400">
          We usually review within 24 hours.
        </p>
      )}
    </div>
  );
}
