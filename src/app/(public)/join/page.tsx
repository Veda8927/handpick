"use client";

import { useEffect, useState, useMemo } from "react";
import { submitProviderApplication } from "./actions";
import Navbar from "@/components/shared/navbar";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Search,
  Check,
  Send,
  HelpCircle,
} from "lucide-react";
import { CATEGORY_GROUPS, ALL_CATEGORIES } from "@/config/categories";
import type { ServiceCategory, CategoryGroup } from "@/config/categories";
import PhoneInput from "@/components/shared/phone-input";
import PasswordInput from "@/components/shared/password-strength";
import AddressInput from "@/components/shared/address-input";
import { createClient as createSupabaseClient } from "@/utils/supabase/client";

/* ── Constants ─────────────────────────────────────────── */

const inputStyles =
  "h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] pl-11 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none";

const inputStylesNoIcon =
  "h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none";

function InputIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
      {children}
    </div>
  );
}

const stepAnim = {
  initial: { opacity: 0, x: 30 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -30 },
  transition: { duration: 0.25, ease: [0.25, 1, 0.5, 1] as const },
};

const TOTAL_STEPS = 4; // category → profession → account → location

/* ── Email Validation ──────────────────────────────────── */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ── Component ─────────────────────────────────────────── */

export default function JoinPage() {
  // Step state: 1=category, 2=profession, 3=account, 4=location
  // "not_listed" = separate dead-end flow
  const [step, setStep] = useState<number | "not_listed">(1);

  // Category & profession
  const [categorySearch, setCategorySearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<CategoryGroup | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);

  // "Not listed" request form
  const [requestProfession, setRequestProfession] = useState("");
  const [requestFullName, setRequestFullName] = useState("");
  const [requestEmail, setRequestEmail] = useState("");
  const [requestPhone, setRequestPhone] = useState("");
  const [, setRequestPhoneValid] = useState(false);
  const [requestNotes, setRequestNotes] = useState("");
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  // Step 3: Account
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneValid, setPhoneValid] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordValid, setPasswordValid] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  // Step 4: Location
  const [addressValid, setAddressValid] = useState(false);

  // Form state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ── Validation ─────────────────────────────────────── */
  const emailValid = EMAIL_RE.test(email);
  const emailError = emailTouched && email.length > 0 && !emailValid;
  const requestEmailValid = EMAIL_RE.test(requestEmail);
  const signedInEmailMatches = signedInEmail !== null && email.trim().toLowerCase() === signedInEmail;

  const step3Valid = firstName.trim().length >= 1 && lastName.trim().length >= 1 && emailValid && phoneValid && (signedInEmailMatches || passwordValid);
  const step4Valid = addressValid;

  const currentStepNum = typeof step === "number" ? step : 1;
  const stepLabels = ["Category", "Profession", "Account details", "Location"];

  /* ── Category Search ────────────────────────────────── */
  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return [];
    const q = categorySearch.toLowerCase();
    return ALL_CATEGORIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [categorySearch]);

  useEffect(() => {
    let mounted = true;
    const supabase = createSupabaseClient();

    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted || !data.user) return;

      const userEmail = data.user.email ?? "";
      if (userEmail) {
        setSignedInEmail(userEmail.toLowerCase());
        setEmail((current) => current || userEmail);
      }

      const metadata = data.user.user_metadata ?? {};
      const metadataName =
        typeof metadata.full_name === "string"
          ? metadata.full_name
          : typeof metadata.name === "string"
            ? metadata.name
            : "";
      const [metadataFirstName, ...metadataLastNameParts] = metadataName
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const metadataLastName = metadataLastNameParts.join(" ");

      if (metadataFirstName) {
        setFirstName((current) => current || metadataFirstName);
      }
      if (metadataLastName) {
        setLastName((current) => current || metadataLastName);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  function handleGroupSelect(group: CategoryGroup) {
    setSelectedGroup(group);
    setStep(2); // go to profession step
  }

  function handleCategorySelect(cat: ServiceCategory) {
    setSelectedCategory(cat);
    const group = CATEGORY_GROUPS.find((g) => g.slug === cat.group);
    setSelectedGroup(group ?? null);
    setStep(3); // skip to account step
  }

  function handleBack() {
    if (step === "not_listed") { setStep(1); return; }
    if (step === 2) { setSelectedGroup(null); setStep(1); return; }
    if (step === 3) {
      // Go back to profession list if we had a group, otherwise category
      if (selectedGroup) { setSelectedCategory(null); setStep(2); }
      else { setStep(1); }
      return;
    }
    if (step === 4) { setStep(3); return; }
  }

  /* ── "Not listed" submission ────────────────────────── */
  async function handleRequestSubmit() {
    setRequestSubmitting(true);
    try {
      // We call the server action to store the category request
      const formData = new FormData();
      formData.set("category_request_name", requestProfession);
      formData.set("category_request_email", requestEmail);
      formData.set("category_request_phone", requestPhone);
      formData.set("category_request_notes", requestNotes);
      // Use a lightweight endpoint - just store the request, don't create an account
      const response = await fetch("/api/category-request", {
        method: "POST",
        body: JSON.stringify({
          name: requestProfession,
          fullName: requestFullName,
          email: requestEmail,
          phone: requestPhone,
          notes: requestNotes,
        }),
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Request failed");
      setRequestSubmitted(true);
    } catch {
      setError("We couldn't submit that request right now. Please try again.");
    }
    setRequestSubmitting(false);
  }

  /* ── Account creation submit ────────────────────────── */
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!step4Valid) return;
    setSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    const result = await submitProviderApplication(formData);
    if (result?.error) {
      setError(result.error);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-10 md:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-2 flex items-center gap-3">
          {(step !== 1) && (
            <button
              type="button"
              onClick={handleBack}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B7280] transition-colors duration-200 hover:bg-white hover:text-[#1a2332] min-h-[44px] min-w-[44px]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[28px]">
              {step === "not_listed" ? "Request a category" : "Join as a professional"}
            </h1>
            {step !== "not_listed" && (
              <p className="mt-0.5 text-[13px] text-[#6B7280]">
                Step {currentStepNum} of {TOTAL_STEPS} &middot; {stepLabels[currentStepNum - 1]}
              </p>
            )}
          </div>
        </div>

        {/* Progress bar */}
        {step !== "not_listed" && (
          <div className="mb-8 h-1 overflow-hidden rounded-full bg-gray-200">
            <motion.div
              className="h-full rounded-full bg-[#1a2332]"
              initial={false}
              animate={{ width: `${(currentStepNum / TOTAL_STEPS) * 100}%` }}
              transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
            />
          </div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-[13px] text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">

            {/* ══════════ STEP 1 - Pick a Category ══════════ */}
            {step === 1 && (
              <motion.div key="s1" {...stepAnim}>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                  What type of services do you offer?
                </h2>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Pick the category that fits your work best.
                </p>

                {/* Search */}
                <div className="relative mt-6">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    placeholder="Search for your profession..."
                    className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                  />
                </div>

                {/* Search results - direct to profession */}
                {categorySearch.trim() && (
                  <div className="mt-3 space-y-2">
                    {filteredCategories.length > 0 ? (
                      filteredCategories.map((cat, idx) => {
                        const Icon = cat.icon;
                        return (
                          <motion.button
                            key={cat.slug}
                            type="button"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.03, duration: 0.15 }}
                            onClick={() => handleCategorySelect(cat)}
                            className="group flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-sm transition-all duration-200 hover:shadow-md"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: cat.color + "20" }}>
                              <Icon className="h-5 w-5" style={{ color: cat.color }} />
                            </div>
                            <div className="flex-1">
                              <p className="text-[14px] font-semibold text-[#1a2332]">{cat.label}</p>
                              <p className="text-[12px] text-[#6B7280]">{cat.description}</p>
                            </div>
                            {!cat.available && (
                              <span className="group/tip relative shrink-0 cursor-default rounded-full bg-[#E9F6EE] px-2.5 py-1 text-[10px] font-medium text-[#1D7A4F]">Early access<span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a2332] px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100">Available now for professionals</span></span>
                            )}
                          </motion.button>
                        );
                      })
                    ) : (
                      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
                        <p className="text-[13px] text-[#6B7280]">No results for &ldquo;{categorySearch}&rdquo;</p>
                        <p className="mt-1 text-[12px] text-[#9CA3AF]">Try a different search or use the categories below.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Category group grid (default view) */}
                {!categorySearch.trim() && (
                  <div className="mt-6">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1a2332]/25">
                      Browse by category
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {CATEGORY_GROUPS.map((group, idx) => {
                        const Icon = group.icon;
                        return (
                          <motion.button
                            key={group.slug}
                            type="button"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.03, duration: 0.2 }}
                            onClick={() => handleGroupSelect(group)}
                            className="group relative flex flex-col items-center rounded-2xl bg-white p-5 text-center shadow-sm transition-all duration-200 hover:shadow-md"
                          >
                            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl" style={{ backgroundColor: group.color + "25" }}>
                              <Icon className="h-5 w-5" style={{ color: group.color }} />
                            </div>
                            <p className="text-[13px] font-semibold text-[#1a2332]">{group.name}</p>
                            <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{group.description}</p>
                            {!group.available && (
                              <span className="group/tip relative mt-2 cursor-default rounded-full bg-[#E9F6EE] px-2 py-0.5 text-[9px] font-medium text-[#1D7A4F]">Early access<span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a2332] px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100">Available now for professionals</span></span>
                            )}
                          </motion.button>
                        );
                      })}

                      {/* "Not listed" card - same styling as category cards */}
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: CATEGORY_GROUPS.length * 0.03, duration: 0.2 }}
                        onClick={() => setStep("not_listed")}
                        className="group relative flex flex-col items-center rounded-2xl border-2 border-dashed border-gray-200 bg-white p-5 text-center transition-all duration-200 hover:border-gray-300 hover:shadow-sm"
                      >
                        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100">
                          <HelpCircle className="h-5 w-5 text-[#9CA3AF]" />
                        </div>
                        <p className="text-[13px] font-semibold text-[#1a2332]">Not listed?</p>
                        <p className="mt-0.5 text-[11px] text-[#9CA3AF]">Request a new category</p>
                      </motion.button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ══════════ STEP 2 - Pick a Profession ══════════ */}
            {step === 2 && selectedGroup && (
              <motion.div key="s2" {...stepAnim}>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                  What kind of {selectedGroup.name.toLowerCase()} professional are you?
                </h2>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Choose the profession that best matches your work.
                </p>

                <div className="mt-6 space-y-2">
                  {selectedGroup.categories.map((cat, idx) => {
                    const Icon = cat.icon;
                    return (
                      <motion.button
                        key={cat.slug}
                        type="button"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04, duration: 0.2 }}
                        onClick={() => handleCategorySelect(cat)}
                        className="flex w-full items-center gap-4 rounded-2xl bg-white p-5 text-left shadow-sm transition-all duration-200 hover:shadow-md"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: cat.color + "20" }}>
                          <Icon className="h-5 w-5" style={{ color: cat.color }} />
                        </div>
                        <div className="flex-1">
                          <p className="text-[14px] font-semibold text-[#1a2332]">{cat.label}</p>
                          <p className="text-[12px] text-[#6B7280]">{cat.description}</p>
                        </div>
                        {!cat.available && (
                          <span className="group/tip relative shrink-0 cursor-default rounded-full bg-[#E9F6EE] px-2.5 py-1 text-[10px] font-medium text-[#1D7A4F]">Early access<span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a2332] px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100">Available now for professionals</span></span>
                        )}
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5" />
                      </motion.button>
                    );
                  })}

                  {/* "Not what I do" at end of profession list */}
                  <button
                    type="button"
                    onClick={() => setStep("not_listed")}
                    className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-gray-200 p-5 text-left transition-all duration-200 hover:border-gray-300 hover:bg-white"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100">
                      <HelpCircle className="h-5 w-5 text-[#9CA3AF]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#1a2332]">My profession isn't here</p>
                      <p className="text-[12px] text-[#6B7280]">Request a new category - we'll get back to you</p>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}

            {/* ══════════ "NOT LISTED" - Request Flow (dead-end) ══════════ */}
            {step === "not_listed" && (
              <motion.div key="not-listed" {...stepAnim}>
                {!requestSubmitted ? (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                        Tell us about your profession
                      </h2>
                      <p className="mt-1 text-[13px] text-[#6B7280]">
                        We're expanding to new categories all the time. Share your details and we'll reach out when your profession is available.
                      </p>
                    </div>

                    <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
                      <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Your profession</label>
                        <input
                          type="text"
                          value={requestProfession}
                          onChange={(e) => setRequestProfession(e.target.value)}
                          placeholder="e.g. Dog Groomer, Interior Designer, Personal Chef"
                          className={inputStylesNoIcon}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Your name</label>
                        <div className="relative">
                          <InputIcon><User className="h-4 w-4" /></InputIcon>
                          <input
                            type="text"
                            value={requestFullName}
                            onChange={(e) => setRequestFullName(e.target.value)}
                            className={inputStyles}
                            placeholder="Full name"
                            name="request_full_name"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Email address</label>
                        <div className="relative">
                          <InputIcon><Mail className="h-4 w-4" /></InputIcon>
                          <input
                            type="email"
                            value={requestEmail}
                            onChange={(e) => setRequestEmail(e.target.value)}
                            placeholder="you@example.com"
                            className={inputStyles}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-[#9CA3AF]">We'll use this to notify you when your category is live.</p>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Phone number</label>
                        <PhoneInput
                          name="request_phone"
                          onChange={(full, valid) => { setRequestPhone(full); setRequestPhoneValid(valid); }}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Anything else? <span className="font-normal text-[#9CA3AF]">(optional)</span></label>
                        <textarea
                          value={requestNotes}
                          onChange={(e) => setRequestNotes(e.target.value)}
                          placeholder="Tell us about the services you offer, your experience, or your business"
                          rows={3}
                          className="w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!requestProfession.trim() || !requestEmailValid || requestSubmitting}
                      onClick={handleRequestSubmit}
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 min-h-[44px]"
                    >
                      {requestSubmitting ? "Submitting..." : "Submit request"}
                      {!requestSubmitting && <Send className="h-4 w-4" />}
                    </button>
                  </div>
                ) : (
                  /* Success state */
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10"
                  >
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500">
                        <Check className="h-5 w-5 text-white" strokeWidth={3} />
                      </div>
                    </div>
                    <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332]">
                      Request received
                    </h2>
                    <p className="mx-auto mt-3 max-w-sm text-[14px] leading-relaxed text-[#6B7280]">
                      Thanks for your interest! We've noted your profession and contact details. Our team will reach out to <strong className="text-[#1a2332]">{requestEmail}</strong> when your category becomes available.
                    </p>
                    <button
                      type="button"
                      onClick={() => { setStep(1); setRequestSubmitted(false); setRequestProfession(""); setRequestFullName(""); setRequestEmail(""); setRequestPhone(""); setRequestNotes(""); }}
                      className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl border border-gray-200 px-6 text-[13px] font-medium text-[#1a2332] transition-colors hover:bg-[#FAFAFA] min-h-[44px]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to categories
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* ══════════ STEP 3 - Account Details ══════════ */}
            {step === 3 && (
              <motion.div key="s3" {...stepAnim} className="space-y-6">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                    Account details
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    Already have a customer account? Use the same email while signed in and we&apos;ll add your professional profile to it.
                  </p>
                </div>

                {/* Selected profession pill */}
                {selectedCategory && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#1a2332]/5 px-4 py-2.5">
                    <selectedCategory.icon className="h-4 w-4 text-[#1a2332]/40" />
                    <span className="text-[13px] font-medium text-[#1a2332]">{selectedCategory.label}</span>
                    {!selectedCategory.available && (
                      <span className="group/tip relative cursor-default rounded-full bg-[#E9F6EE] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1D7A4F]">
                        Early access
                        <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a2332] px-3 py-1.5 text-[11px] font-medium normal-case tracking-normal text-white opacity-0 shadow-lg transition-opacity group-hover/tip:opacity-100">Available now for professionals</span>
                      </span>
                    )}
                    <button type="button" onClick={() => { setSelectedCategory(null); setStep(selectedGroup ? 2 : 1); }} className="ml-auto text-[12px] text-[#6B7280] hover:text-[#1a2332]">Change</button>
                  </div>
                )}

                <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="first_name" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">First name</label>
                      <input id="first_name" name="first_name" type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputStylesNoIcon} placeholder="First name" />
                    </div>
                    <div>
                      <label htmlFor="last_name" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Last name</label>
                      <input id="last_name" name="last_name" type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputStylesNoIcon} placeholder="Last name" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Email address</label>
                    <div className="relative">
                      <InputIcon><Mail className="h-4 w-4" /></InputIcon>
                      <input
                        id="email" name="email" type="email" required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onBlur={() => setEmailTouched(true)}
                        className={`${inputStyles} ${emailError ? "!border-red-300" : ""}`}
                        placeholder="you@example.com"
                      />
                    </div>
                    {emailError && <p className="mt-1.5 text-[12px] text-red-500">Please enter a valid email address</p>}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">Phone number</label>
                    <PhoneInput name="phone" required onChange={(fullNumber, valid) => { setPhoneNumber(fullNumber); setPhoneValid(valid); }} />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">
                      Password
                    </label>
                    {signedInEmailMatches ? (
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-[12px] leading-relaxed text-emerald-700">
                        You&apos;re signed in with this email. We&apos;ll use your current login and add the professional profile to this account.
                      </div>
                    ) : (
                      <PasswordInput name="password" required onChange={(pw, valid) => { setPassword(pw); setPasswordValid(valid); }} />
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!step3Valid}
                  onClick={() => setStep(4)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 min-h-[44px]"
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            )}

            {/* ══════════ STEP 4 - Location & Submit ══════════ */}
            {step === 4 && (
              <motion.div key="s4" {...stepAnim} className="space-y-6">
                {/* Hidden inputs carrying forward Step 3 values */}
                <input type="hidden" name="first_name" value={firstName} />
                <input type="hidden" name="last_name" value={lastName} />
                <input type="hidden" name="full_name" value={`${firstName} ${lastName}`.trim()} />
                <input type="hidden" name="email" value={email} />
                <input type="hidden" name="phone" value={phoneNumber} />
                <input type="hidden" name="password" value={password} />
                {selectedCategory && <input type="hidden" name="service_category" value={selectedCategory.slug} />}

                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1a2332] sm:text-[24px]">
                    Where are you based?
                  </h2>
                  <p className="mt-1 text-[13px] text-[#6B7280]">
                    Customers near you will find your profile. You can refine your service area later.
                  </p>
                </div>

                <div className="rounded-2xl bg-white p-6 shadow-sm">
                  <AddressInput
                    name="salon_address"
                    neighbourhoodName="salon_neighbourhood"
                    latName="salon_lat"
                    lngName="salon_lng"
                    required
                    onAddressChange={(parsed) => {
                      setAddressValid(
                        parsed !== null &&
                        parsed.full.trim().length > 5 &&
                        parsed.neighbourhood.trim().length > 0
                      );
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !step4Valid}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1a2332] text-[14px] font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 min-h-[44px]"
                >
                  {submitting ? "Creating your pro account..." : "Create your pro account"}
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </motion.div>
            )}

          </AnimatePresence>
        </form>
      </div>
    </div>
  );
}
