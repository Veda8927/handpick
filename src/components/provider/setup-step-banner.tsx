import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ProviderSetupStep } from "@/lib/provider-flow";

interface ProviderSetupStepBannerProps {
  currentStepKey: ProviderSetupStep["key"];
  steps: ProviderSetupStep[];
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
  nextHref?: string;
  nextLabel?: string;
  finishLaterHref?: string;
  finishLaterLabel?: string;
  /** When false the Next button is disabled with a muted style */
  canProceed?: boolean;
}

const STEP_LABELS: Record<ProviderSetupStep["key"], string> = {
  services: "Services",
  availability: "Availability",
};

export default function ProviderSetupStepBanner({
  currentStepKey,
  steps,
  title,
  description,
  backHref = "/dashboard",
  nextHref,
  nextLabel,
  finishLaterHref,
  finishLaterLabel = "Finish later",
  canProceed = true,
}: ProviderSetupStepBannerProps) {
  const currentIndex = steps.findIndex((step) => step.key === currentStepKey);
  const currentStep = steps[currentIndex];
  const totalSteps = steps.length;

  if (!currentStep) return null;

  return (
    <section className="pb-4">
      {/* ── Back + heading ── */}
      <div className="mb-2 flex items-center gap-3">
        <Link
          href={backHref}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition-colors duration-200 hover:bg-white hover:text-gray-900 min-h-[44px] min-w-[44px]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Step {currentIndex + 1} of {totalSteps} &middot; {STEP_LABELS[currentStepKey]}
          </p>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="mb-6 h-1 overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full bg-gray-900 transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / totalSteps) * 100}%` }}
        />
      </div>

      {/* ── Description + next ── */}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <p className="max-w-lg text-sm leading-[1.7] text-gray-500">
          {description}
        </p>
        {(nextHref && nextLabel) || finishLaterHref ? (
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            {nextHref && nextLabel ? (
              canProceed ? (
                <Link
                  href={nextHref}
                  className="inline-flex h-10 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90"
                >
                  {nextLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex h-10 min-h-[44px] cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-gray-900/30 px-4 text-sm font-semibold text-white">
                  {nextLabel}
                  <ArrowRight className="h-4 w-4" />
                </span>
              )
            ) : null}
            {finishLaterHref ? (
              <Link
                href={finishLaterHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-medium text-gray-500 transition-colors duration-200 hover:border-gray-900 hover:text-gray-900"
              >
                {finishLaterLabel}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
