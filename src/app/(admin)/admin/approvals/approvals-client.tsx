"use client";

import Image from "next/image";
import { useState } from "react";
import type { ComponentType } from "react";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  XCircle,
} from "lucide-react";
import { approveProvider, rejectProvider, sendFeedback } from "./actions";

interface ProviderSubmission {
  id: string;
  slug: string;
  status: string;
  admin_notes: string | null;
  salon_address_full: string | null;
  salon_neighbourhood: string | null;
  profile_submitted_at: string | null;
  created_at: string;
  users: {
    full_name: string;
    email: string;
    phone: string | null;
    avatar_url: string | null;
  };
  portfolio_photos: {
    id: string;
    storage_url: string;
    category: string;
    sort_order: number | null;
  }[];
  provider_services: {
    custom_name: string | null;
    price: number;
    duration_mins: number;
    is_active: boolean;
    service_templates: { name: string } | null;
  }[];
  provider_weekly_hours: {
    day_of_week: number;
    open_at: string;
    close_at: string;
  }[];
}

interface ApprovalsClientProps {
  providers: ProviderSubmission[];
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ApprovalsClient({ providers }: ApprovalsClientProps) {
  const [actionState, setActionState] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<Record<string, string>>({});
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({});

  function setError(id: string, message: string | null) {
    setActionError((state) => {
      const next = { ...state };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });
  }

  async function handleApprove(id: string) {
    setError(id, null);
    setActionState((state) => ({ ...state, [id]: "approving" }));
    const result = await approveProvider(id);
    if (result?.error) {
      setActionState((state) => ({ ...state, [id]: "" }));
      setError(id, result.error);
      return;
    }
    setActionState((state) => ({ ...state, [id]: "approved" }));
  }

  async function handleReject(id: string) {
    const reason = feedbackText[id]?.trim();
    if (!reason) {
      setError(id, "Add a note before declining.");
      return;
    }
    const confirmed = window.confirm("Decline this application?");
    if (!confirmed) return;

    setError(id, null);
    setActionState((state) => ({ ...state, [id]: "rejecting" }));
    const result = await rejectProvider(id, reason);
    if (result?.error) {
      setActionState((state) => ({ ...state, [id]: "" }));
      setError(id, result.error);
      return;
    }
    setActionState((state) => ({ ...state, [id]: "rejected" }));
  }

  async function handleFeedback(id: string) {
    const text = feedbackText[id]?.trim();
    if (!text) {
      setError(id, "Add a note before requesting changes.");
      return;
    }

    setError(id, null);
    setActionState((state) => ({ ...state, [id]: "sending" }));
    const result = await sendFeedback(id, text);
    if (result?.error) {
      setActionState((state) => ({ ...state, [id]: "" }));
      setError(id, result.error);
      return;
    }
    setActionState((state) => ({ ...state, [id]: "feedback_sent" }));
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
            Approvals
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review the required details, then approve or send one clear note.
          </p>
        </div>
        <p className="text-sm font-medium text-[#6B7280]">
          {providers.length} pending
        </p>
      </header>

      {providers.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-base font-semibold text-[#1a2332]">No approvals waiting</p>
          <p className="mt-1 text-sm text-[#6B7280]">New submissions will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {providers.map((provider) => (
            <ApprovalCard
              key={provider.id}
              provider={provider}
              state={actionState[provider.id]}
              error={actionError[provider.id]}
              feedback={feedbackText[provider.id] ?? ""}
              onFeedbackChange={(value) =>
                setFeedbackText((state) => ({ ...state, [provider.id]: value }))
              }
              onApprove={() => handleApprove(provider.id)}
              onReject={() => handleReject(provider.id)}
              onFeedback={() => handleFeedback(provider.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ApprovalCard({
  provider,
  state,
  error,
  feedback,
  onFeedbackChange,
  onApprove,
  onReject,
  onFeedback,
}: {
  provider: ProviderSubmission;
  state?: string;
  error?: string;
  feedback: string;
  onFeedbackChange: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
}) {
  const user = provider.users;
  const services = (provider.provider_services ?? []).filter((service) => service.is_active);
  const hours = [...(provider.provider_weekly_hours ?? [])].sort(
    (a, b) => a.day_of_week - b.day_of_week
  );
  const photos = [...(provider.portfolio_photos ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .slice(0, 4);
  const submittedAt = provider.profile_submitted_at ?? provider.created_at;
  const completedState = ["approved", "rejected", "feedback_sent"].includes(state ?? "");
  const canAct = provider.status === "pending" && !completedState;

  return (
    <article className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
            {user.avatar_url ? (
              <Image src={user.avatar_url} alt={user.full_name} fill className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-base font-semibold text-[#6B7280]">
                {user.full_name.charAt(0)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#1a2332]">
                {user.full_name}
              </h2>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                Pending
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </span>
              {user.phone ? (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {user.phone}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatDate(submittedAt)}
              </span>
            </div>
          </div>
        </div>

        <a
          href={`/providers/${provider.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-[#1a2332] transition-colors hover:bg-gray-50"
        >
          <ExternalLink className="h-4 w-4" />
          Preview
        </a>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <section className="grid gap-3 sm:grid-cols-3">
            <DetailPill label="Location" value={provider.salon_neighbourhood || "Missing"} />
            <DetailPill label="Services" value={`${services.length} active`} />
            <DetailPill label="Availability" value={`${hours.length} weekly shift${hours.length === 1 ? "" : "s"}`} />
          </section>

          <section className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7280]" />
              <div>
                <p className="text-sm font-semibold text-[#1a2332]">Address</p>
                <p className="mt-1 text-sm leading-6 text-[#6B7280]">
                  {provider.salon_address_full || "No address submitted"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-semibold text-[#1a2332]">Services</p>
            {services.length > 0 ? (
              <div className="mt-3 divide-y divide-gray-100">
                {services.map((service, index) => (
                  <div
                    key={`${service.custom_name ?? service.service_templates?.name ?? "service"}-${index}`}
                    className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="text-sm text-[#1a2332]">
                      {service.custom_name ?? service.service_templates?.name ?? "Untitled service"}
                    </span>
                    <span className="text-sm font-medium text-[#1a2332]">
                      {formatMoney(service.price)} · {service.duration_mins} min
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-amber-700">No active services submitted.</p>
            )}
          </section>

          <section className="rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-semibold text-[#1a2332]">Availability</p>
            {hours.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {hours.map((hour, index) => (
                  <span
                    key={`${hour.day_of_week}-${hour.open_at}-${hour.close_at}-${index}`}
                    className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-[#4F5662]"
                  >
                    {`${DAY_LABELS[hour.day_of_week] ?? "Day"} ${formatTime(hour.open_at)}-${formatTime(hour.close_at)}`}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-amber-700">No weekly availability submitted.</p>
            )}
          </section>

          {photos.length > 0 ? (
            <section className="grid grid-cols-4 gap-2">
              {photos.map((photo) => (
                <a
                  key={photo.id}
                  href={photo.storage_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative aspect-square overflow-hidden rounded-lg bg-gray-100"
                >
                  <Image src={photo.storage_url} alt="Portfolio" fill className="object-cover" />
                </a>
              ))}
            </section>
          ) : null}

          {provider.admin_notes ? (
            <section className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Previous note: {provider.admin_notes}
            </section>
          ) : null}
        </div>

        <DecisionPanel
          state={state}
          error={error}
          feedback={feedback}
          canAct={canAct}
          onFeedbackChange={onFeedbackChange}
          onApprove={onApprove}
          onReject={onReject}
          onFeedback={onFeedback}
        />
      </div>
    </article>
  );
}

function DetailPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
      <p className="text-xs font-medium text-[#6B7280]">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-[#1a2332]">{value}</p>
    </div>
  );
}

function DecisionPanel({
  state,
  error,
  feedback,
  canAct,
  onFeedbackChange,
  onApprove,
  onReject,
  onFeedback,
}: {
  state?: string;
  error?: string;
  feedback: string;
  canAct: boolean;
  onFeedbackChange: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
}) {
  if (state === "approved") return <ActionDone icon={CheckCircle} text="Approved" tone="green" />;
  if (state === "rejected") return <ActionDone icon={XCircle} text="Declined" tone="red" />;
  if (state === "feedback_sent") return <ActionDone icon={MessageSquare} text="Changes requested" tone="blue" />;

  return (
    <aside className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <button
        type="button"
        onClick={onApprove}
        disabled={!canAct || state === "approving"}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-600/40"
      >
        <CheckCircle className="h-4 w-4" />
        {state === "approving" ? "Approving..." : "Approve"}
      </button>

      <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
        Note
      </label>
      <textarea
        value={feedback}
        onChange={(event) => onFeedbackChange(event.target.value)}
        disabled={!canAct}
        rows={4}
        placeholder="Only needed for changes or decline."
        className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm leading-6 text-[#1a2332] outline-none transition focus:border-[#1a2332]/30 disabled:bg-gray-100"
      />

      <div className="mt-2 grid gap-2">
        <button
          type="button"
          onClick={onFeedback}
          disabled={!canAct || state === "sending"}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-[#1a2332] transition hover:bg-white/70 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MessageSquare className="h-4 w-4" />
          {state === "sending" ? "Sending..." : "Request changes"}
        </button>
        <button
          type="button"
          onClick={onReject}
          disabled={!canAct || state === "rejecting"}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <XCircle className="h-4 w-4" />
          {state === "rejecting" ? "Declining..." : "Decline"}
        </button>
      </div>

      {error ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </aside>
  );
}

function ActionDone({
  icon: Icon,
  text,
  tone,
}: {
  icon: ComponentType<{ className?: string }>;
  text: string;
  tone: "green" | "red" | "blue";
}) {
  const className =
    tone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : tone === "red"
        ? "border-red-200 bg-red-50 text-red-600"
        : "border-blue-200 bg-blue-50 text-blue-700";

  return (
    <aside className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${className}`}>
      <Icon className="h-4 w-4" />
      {text}
    </aside>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));
}

function formatTime(value: string) {
  return value.slice(0, 5);
}
