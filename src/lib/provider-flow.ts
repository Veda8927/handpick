import type { ProviderStatus, UserRole } from "@/lib/types/database";

const ONBOARDING_PROVIDER_STATUSES: readonly ProviderStatus[] = [
  "draft",
  "needs_revision",
];

const DASHBOARD_PROVIDER_STATUSES: readonly ProviderStatus[] = [
  "approved",
];

const STATUS_PAGE_PROVIDER_STATUSES: readonly ProviderStatus[] = [
  "pending",
  "rejected",
  "suspended",
];

export interface ProviderSubmissionSnapshot {
  bio: string | null;
  salonAddress: string | null;
  salonNeighbourhood: string | null;
  portfolioPhotoCount: number;
  serviceCount: number;
  availableSlotCount: number;
}

export interface ProviderSubmissionRequirement {
  key: "services" | "availability";
  label: string;
  done: boolean;
}

export interface ProviderSetupStep {
  key: "services" | "availability";
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  done: boolean;
}

export function getSafeNextPath(next: string | null | undefined, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export function canAccessProviderDashboard(status: ProviderStatus | null | undefined) {
  return status != null && DASHBOARD_PROVIDER_STATUSES.includes(status);
}

export function canAccessProviderOnboarding(status: ProviderStatus | null | undefined) {
  return status != null && ONBOARDING_PROVIDER_STATUSES.includes(status);
}

export function canAccessProviderWorkArea(status: ProviderStatus | null | undefined) {
  return canAccessProviderDashboard(status) || canAccessProviderOnboarding(status);
}

export function canAccessProviderStatusPage(status: ProviderStatus | null | undefined) {
  return status != null && STATUS_PAGE_PROVIDER_STATUSES.includes(status);
}

export function getProviderHomePath(status: ProviderStatus | null | undefined) {
  if (!status) return "/join";
  if (status === "approved") return "/dashboard";
  if (status === "draft") return "/dashboard/services";
  if (status === "needs_revision") return "/dashboard/get-started";
  return "/application-status";
}

export function canAccessProviderOnboardingPath(
  status: ProviderStatus | null | undefined,
  path: string
) {
  if (!canAccessProviderOnboarding(status)) return false;
  return (
    path === "/dashboard/get-started" ||
    path.startsWith("/dashboard/get-started/") ||
    path === "/dashboard/profile" ||
    path.startsWith("/dashboard/profile/") ||
    path === "/dashboard/services" ||
    path.startsWith("/dashboard/services/") ||
    path === "/dashboard/availability" ||
    path.startsWith("/dashboard/availability/")
  );
}

export function canProviderUseCustomerPath(path: string) {
  return (
    path === "/" ||
    path.startsWith("/account") ||
    path.startsWith("/book") ||
    path.startsWith("/browse") ||
    path.startsWith("/categories") ||
    path.startsWith("/providers")
  );
}

export function getRoleHomePath(
  role: UserRole | null | undefined,
  providerStatus?: ProviderStatus | null
) {
  if (role === "admin") return "/admin/approvals";
  if (role === "provider") return getProviderHomePath(providerStatus);
  return "/";
}

export function getProviderSubmissionRequirements(
  snapshot: ProviderSubmissionSnapshot
): ProviderSubmissionRequirement[] {
  return [
    {
      key: "services",
      label: "Add at least 1 service",
      done: snapshot.serviceCount >= 1,
    },
    {
      key: "availability",
      label: "Set at least 1 available shift",
      done: snapshot.availableSlotCount >= 1,
    },
  ];
}

export function getProviderSetupSteps(
  snapshot: ProviderSubmissionSnapshot
): ProviderSetupStep[] {
  return [
    {
      key: "services",
      eyebrow: "Step 1",
      title: "Your services",
      description: "What you offer, pricing, and duration.",
      href: "/dashboard/services",
      ctaLabel: snapshot.serviceCount > 0 ? "Edit services" : "Add services",
      done: snapshot.serviceCount >= 1,
    },
    {
      key: "availability",
      eyebrow: "Step 2",
      title: "Your availability",
      description: "When you can take bookings.",
      href: "/dashboard/availability",
      ctaLabel:
        snapshot.availableSlotCount > 0 ? "Edit availability" : "Set availability",
      done: snapshot.availableSlotCount >= 1,
    },
  ];
}

export function getCompletedProviderSetupStepCount(
  snapshot: ProviderSubmissionSnapshot
) {
  return getProviderSetupSteps(snapshot).filter((step) => step.done).length;
}

export function getNextProviderSetupStep(
  snapshot: ProviderSubmissionSnapshot
) {
  return getProviderSetupSteps(snapshot).find((step) => !step.done) ?? null;
}

export function getProviderSetupResumePath(snapshot: ProviderSubmissionSnapshot) {
  return getNextProviderSetupStep(snapshot)?.href ?? "/dashboard/get-started";
}

export function getCurrentProviderSetupStep(
  snapshot: ProviderSubmissionSnapshot
) {
  const steps = getProviderSetupSteps(snapshot);
  return steps.find((step) => !step.done) ?? steps[steps.length - 1] ?? null;
}

export function getProviderSetupProgressPercent(
  snapshot: ProviderSubmissionSnapshot
) {
  const steps = getProviderSetupSteps(snapshot);
  if (steps.length === 0) return 0;
  return Math.round(
    (getCompletedProviderSetupStepCount(snapshot) / steps.length) * 100
  );
}

export function isProviderReadyForReview(snapshot: ProviderSubmissionSnapshot) {
  return getProviderSubmissionRequirements(snapshot).every((item) => item.done);
}

export function isMissingProviderOnboardingSchemaError(
  message: string | null | undefined
) {
  const msg = message?.toLowerCase() ?? "";

  return (
    msg.includes("providers.service_category") ||
    msg.includes("providers.profile_submitted_at") ||
    msg.includes("providers.setup_completed_at") ||
    msg.includes('provider_status: "draft"') ||
    msg.includes('provider_status: "needs_revision"')
  );
}

export const PROVIDER_ONBOARDING_MIGRATION_ERROR =
  "Your Supabase database is missing provider onboarding migration 00004. Apply supabase/migrations/00004_provider_onboarding.sql and try again.";
