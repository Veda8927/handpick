import { describe, expect, it } from "vitest";
import {
  canAccessProviderDashboard,
  canAccessProviderOnboarding,
  canAccessProviderOnboardingPath,
  canAccessProviderStatusPage,
  canAccessProviderWorkArea,
  getCompletedProviderSetupStepCount,
  getCurrentProviderSetupStep,
  getProviderHomePath,
  getProviderSetupResumePath,
  getProviderSetupProgressPercent,
  getProviderSetupSteps,
  getProviderSubmissionRequirements,
  getSafeNextPath,
  getNextProviderSetupStep,
  isProviderReadyForReview,
} from "./provider-flow";

describe("provider flow routing", () => {
  it("routes setup states to guided onboarding", () => {
    expect(getProviderHomePath("draft")).toBe("/dashboard/services");
    expect(getProviderHomePath("needs_revision")).toBe("/dashboard/get-started");
  });

  it("routes approved providers to the dashboard", () => {
    expect(getProviderHomePath("approved")).toBe("/dashboard");
  });

  it("routes review and blocked states to the status page", () => {
    expect(getProviderHomePath("pending")).toBe("/application-status");
    expect(getProviderHomePath("rejected")).toBe("/application-status");
    expect(getProviderHomePath("suspended")).toBe("/application-status");
  });

  it("matches dashboard/status access helpers", () => {
    expect(canAccessProviderDashboard("draft")).toBe(false);
    expect(canAccessProviderDashboard("approved")).toBe(true);
    expect(canAccessProviderOnboarding("draft")).toBe(true);
    expect(canAccessProviderWorkArea("needs_revision")).toBe(true);
    expect(canAccessProviderWorkArea("pending")).toBe(false);
    expect(canAccessProviderDashboard("pending")).toBe(false);
    expect(canAccessProviderStatusPage("pending")).toBe(true);
    expect(canAccessProviderStatusPage("approved")).toBe(false);
  });

  it("limits setup providers to onboarding paths", () => {
    expect(canAccessProviderOnboardingPath("draft", "/dashboard/profile")).toBe(true);
    expect(canAccessProviderOnboardingPath("draft", "/dashboard/services")).toBe(true);
    expect(canAccessProviderOnboardingPath("draft", "/dashboard/bookings")).toBe(false);
    expect(canAccessProviderOnboardingPath("approved", "/dashboard/profile")).toBe(false);
  });
});

describe("safe next redirects", () => {
  it("allows same-origin relative paths", () => {
    expect(getSafeNextPath("/dashboard/bookings")).toBe("/dashboard/bookings");
  });

  it("rejects absolute and protocol-relative redirects", () => {
    expect(getSafeNextPath("https://evil.com", "/")).toBe("/");
    expect(getSafeNextPath("//evil.com", "/")).toBe("/");
  });
});

describe("provider submission readiness", () => {
  const completeSnapshot = {
    bio: "Color specialist with ten years behind the chair.",
    salonAddress: "123 Main St, Fort Collins, CO 80524",
    salonNeighbourhood: "Old Town",
    portfolioPhotoCount: 3,
    serviceCount: 3,
    availableSlotCount: 4,
  };

  it("marks every requirement complete when onboarding data is present", () => {
    const requirements = getProviderSubmissionRequirements(completeSnapshot);
    expect(requirements.every((item) => item.done)).toBe(true);
    expect(isProviderReadyForReview(completeSnapshot)).toBe(true);
  });

  it("blocks review submission when required onboarding pieces are missing", () => {
    const requirements = getProviderSubmissionRequirements({
      ...completeSnapshot,
      serviceCount: 0,
      portfolioPhotoCount: 0,
      availableSlotCount: 0,
    });

    expect(requirements.find((item) => item.key === "services")?.done).toBe(false);
    expect(
      requirements.find((item) => item.key === "availability")?.done
    ).toBe(false);
    expect(
      isProviderReadyForReview({
        ...completeSnapshot,
        serviceCount: 0,
        portfolioPhotoCount: 0,
        availableSlotCount: 0,
      })
    ).toBe(false);
  });

  it("builds the guided setup steps in the intended order", () => {
    const steps = getProviderSetupSteps(completeSnapshot);

    expect(steps.map((step) => step.key)).toEqual([
      "services",
      "availability",
    ]);
    expect(getCompletedProviderSetupStepCount(completeSnapshot)).toBe(2);
    expect(getCurrentProviderSetupStep(completeSnapshot)?.key).toBe(
      "availability"
    );
    expect(getProviderSetupProgressPercent(completeSnapshot)).toBe(100);
    expect(getNextProviderSetupStep(completeSnapshot)).toBeNull();
  });

  it("points providers to the next unfinished setup step", () => {
    const snapshot = {
      ...completeSnapshot,
      serviceCount: 0,
      availableSlotCount: 0,
    };

    expect(getCompletedProviderSetupStepCount(snapshot)).toBe(0);
    expect(getCurrentProviderSetupStep(snapshot)?.key).toBe("services");
    expect(getProviderSetupProgressPercent(snapshot)).toBe(0);
    expect(getNextProviderSetupStep(snapshot)?.key).toBe("services");
    expect(getProviderSetupResumePath(snapshot)).toBe("/dashboard/services");
  });

  it("returns the checklist when all setup steps are complete but not submitted", () => {
    expect(getProviderSetupResumePath(completeSnapshot)).toBe(
      "/dashboard/get-started"
    );
  });
});
