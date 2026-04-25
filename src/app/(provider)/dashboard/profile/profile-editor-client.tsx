"use client";

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Trash2, Plus, Check, MapPin, ImageIcon, Loader2, ArrowRight } from "lucide-react";
import TravelPricingTiers from "@/components/provider/travel-pricing-tiers";
import AddressInput from "@/components/shared/address-input";
import { SPECIALTIES } from "@/config/specialties";
import {
  updateProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
  uploadCoverPhoto,
  removeCoverPhoto,
  addPortfolioPhoto,
  deletePortfolioPhoto,
} from "./actions";

const YEARS_OPTIONS = [
  { value: "", label: "Select" },
  { value: "0", label: "Under 1 year" },
  { value: "2", label: "1\u20133 years" },
  { value: "4", label: "3\u20135 years" },
  { value: "7", label: "5\u201310 years" },
  { value: "11", label: "10+ years" },
] as const;

interface UserData {
  full_name: string;
  first_name?: string;
  last_name?: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
}

interface ProviderData {
  id: string;
  bio: string | null;
  cover_url?: string | null;
  years_experience: number | null;
  instagram_url: string | null;
  salon_address_full: string | null;
  salon_neighbourhood: string | null;
  salon_lat: number | null;
  salon_lng: number | null;
  home_visits_enabled: boolean;
  home_visit_radius_miles: number | null;
  home_visit_surcharge: number | null;
  parking_note: string | null;
  provider_specialties: { specialty: string }[];
  portfolio_photos: {
    id: string;
    storage_url: string;
    category: string;
    sort_order: number;
  }[];
}

export type ProfileSection = "basics" | "photos" | "location";

interface ProfileEditorClientProps {
  user: UserData;
  provider: ProviderData;
  isSetup?: boolean;
  section?: ProfileSection;
}

const inputClass =
  "h-12 w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 text-sm text-gray-900 placeholder:text-gray-400 transition-colors duration-200 focus:border-[#1a2332]/20 focus:bg-white focus:outline-none";

export default function ProfileEditorClient({
  user,
  provider,
  isSetup = false,
  section,
}: ProfileEditorClientProps) {
  const showBasics = !section || section === "basics";
  const showPhotos = !section || section === "photos";
  const showLocation = !section || section === "location";
  const showOptionalBasics = showBasics && !isSetup;
  const showOptionalLocation = showLocation && !isSetup;
  const showProfileMedia = showPhotos && !isSetup;
  const router = useRouter();
  const [homeVisits, setHomeVisits] = useState(provider.home_visits_enabled);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [portfolioUploadingCount, setPortfolioUploadingCount] = useState(0);

  // File input refs - avoids event bubbling issues with labels inside click handlers
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const portfolioInputRef = useRef<HTMLInputElement>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    setSaving(true);

    const formData = new FormData(e.currentTarget);

    const result = await updateProfile(formData);
    if (result?.error) {
      setError(result.error);
      setSaving(false);
      return;
    }

    if (isSetup && provider.portfolio_photos.length < 3) {
      setSaved(true);
      setSaving(false);
      setError(
        `Profile saved. Upload at least 3 portfolio photos to finish this step (${provider.portfolio_photos.length}/3 added).`
      );
      router.refresh();
      setTimeout(() => setSaved(false), 3000);
      return;
    }

    if (isSetup) {
      // Keep the saving state so the button stays disabled during navigation
      router.push("/dashboard/services");
      return;
    }

    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 3000);
    setSaving(false);
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading("avatar");
    setError(null);
    try {
      const fd = new FormData();
      fd.set("photo", file);
      const result = await uploadProfilePhoto(fd);
      if (result?.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch { setError("Profile photo upload failed."); }
    setUploading(null);
    e.target.value = "";
  }

  async function handleRemoveAvatar() {
    setUploading("avatar");
    const result = await removeProfilePhoto();
    if (result?.error) {
      setError(result.error);
    } else {
      setError(null);
      router.refresh();
    }
    setUploading(null);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading("cover");
    setError(null);
    try {
      const fd = new FormData();
      fd.set("photo", file);
      const result = await uploadCoverPhoto(fd);
      if (result?.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch { setError("Cover photo upload failed."); }
    setUploading(null);
    e.target.value = "";
  }

  async function handleRemoveCover() {
    setUploading("cover");
    const result = await removeCoverPhoto();
    if (result?.error) {
      setError(result.error);
    } else {
      setError(null);
      router.refresh();
    }
    setUploading(null);
  }

  async function handlePortfolioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const selectedFiles = Array.from(files);
    setUploading("portfolio");
    setPortfolioUploadingCount(selectedFiles.length);
    setError(null);
    try {
      const fd = new FormData();
      selectedFiles.forEach((f) => fd.append("photos", f));
      fd.set("category", "other");
      const result = await addPortfolioPhoto(fd);
      if (result?.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch { setError("Photo upload failed."); }
    setUploading(null);
    setPortfolioUploadingCount(0);
    e.target.value = "";
  }

  async function handleDeletePhoto(photoId: string) {
    const result = await deletePortfolioPhoto(photoId);
    if (result?.error) {
      setError(result.error);
    } else {
      setError(null);
      router.refresh();
    }
  }

  const photos = provider.portfolio_photos.sort((a, b) => a.sort_order - b.sort_order);
  const uploadSkeletons = Array.from({
    length: uploading === "portfolio" ? Math.max(portfolioUploadingCount, 1) : 0,
  });
  const derivedFirstName = user.first_name || user.full_name?.split(" ")[0] || "";
  const derivedLastName = user.last_name || user.full_name?.split(" ").slice(1).join(" ") || "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {error}
        </motion.div>
      )}

      {/* Hidden file inputs - triggered via refs to avoid bubbling issues */}
      <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
      <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
      <input ref={portfolioInputRef} type="file" accept="image/*" multiple onChange={handlePortfolioUpload} className="hidden" />

      {showProfileMedia && (<>
      {/* ── Cover image ── */}
      <div className="group relative mb-6 h-32 overflow-hidden rounded-2xl bg-gray-100 sm:h-40">
        {provider.cover_url ? (
          <Image src={provider.cover_url} alt="Cover" fill className="object-cover" />
        ) : null}

        {uploading === "cover" ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        ) : (
          <div className={`absolute inset-0 flex items-center justify-center gap-3 transition-opacity ${provider.cover_url ? "bg-black/40 opacity-100 sm:bg-black/0 sm:opacity-0 sm:group-hover:bg-black/40 sm:group-hover:opacity-100" : "bg-transparent"}`}>
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-gray-900 shadow-sm min-h-[44px]"
            >
              <Camera className="h-4 w-4" />
              {provider.cover_url ? "Change cover" : "Add cover image"}
            </button>
            {provider.cover_url && (
              <button
                type="button"
                onClick={handleRemoveCover}
                className="flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-red-500 shadow-sm min-h-[44px]"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Profile photo (centered, overlapping cover) ── */}
      <div className="mb-6 flex flex-col items-center" style={{ marginTop: "-48px" }}>
        <div className="group relative h-24 w-24 overflow-hidden rounded-full bg-gray-100 ring-4 ring-[#FAFAFA]">
          {user.avatar_url ? (
            <Image src={user.avatar_url} alt={user.full_name} fill className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-3xl font-semibold text-gray-400">
              {derivedFirstName.charAt(0) || "?"}
            </div>
          )}

          {uploading === "avatar" ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-100 transition-all sm:bg-black/0 sm:opacity-0 sm:group-hover:bg-black/30 sm:group-hover:opacity-100"
              aria-label={user.avatar_url ? "Change profile photo" : "Add profile photo"}
            >
              <Camera className="h-5 w-5 text-white" />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            className="text-xs font-medium text-gray-500 transition-colors hover:text-gray-900"
          >
            {user.avatar_url ? "Change" : "Add photo"}
          </button>
          {user.avatar_url && (
            <>
              <span className="text-[#D0D5DB]">&middot;</span>
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="text-xs font-medium text-gray-400 transition-colors hover:text-red-500"
              >
                Remove
              </button>
            </>
          )}
        </div>
      </div>

      </>)}

      <form onSubmit={handleSave} className="space-y-5">
        {showBasics && (<>
        {/* ── First name + Last name ── */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-900">First name</label>
            <input name="first_name" type="text" required defaultValue={derivedFirstName} className={inputClass} placeholder="First name" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-900">Last name</label>
            <input name="last_name" type="text" required defaultValue={derivedLastName} className={inputClass} placeholder="Last name" />
          </div>
        </div>

        {showOptionalBasics && (
          <>
            <input type="hidden" name="specialties_present" value="1" />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900">
                Specialty <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <select
                name="specialties"
                defaultValue={provider.provider_specialties[0]?.specialty ?? ""}
                className={inputClass}
              >
                <option value="">Select</option>
                {SPECIALTIES.map((specialty) => (
                  <option key={specialty.value} value={specialty.value}>
                    {specialty.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {/* ── Bio ── */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-900">Bio</label>
          <textarea
            name="bio"
            rows={3}
            maxLength={300}
            required
            defaultValue={provider.bio ?? ""}
            className="w-full rounded-xl border border-gray-200 bg-[#FAFAFA] px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 transition-colors focus:border-[#1a2332]/20 focus:bg-white focus:outline-none"
            placeholder="Tell clients about yourself and your experience"
          />
        </div>

        {showOptionalBasics && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900">
                Experience <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <select name="years_experience" defaultValue={provider.years_experience ?? ""} className={inputClass}>
                {YEARS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-900">Instagram <span className="font-normal text-gray-400">(optional)</span></label>
              <input name="instagram_url" type="url" defaultValue={provider.instagram_url ?? ""} className={inputClass} placeholder="https://instagram.com/you" />
            </div>
          </div>
        )}

        </>)}
        {showPhotos && (
        /* ── Portfolio photos ── */
        <div className="border-t border-gray-100 pt-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-gray-500" />
              <p className="text-sm font-medium text-gray-900">Portfolio</p>
              <span className={`text-xs ${photos.length < 3 ? "text-[#B76100]" : "text-[#1D7A4F]"}`}>
                {photos.length}/3 min
              </span>
            </div>
            <button
              type="button"
              onClick={() => portfolioInputRef.current?.click()}
              disabled={uploading === "portfolio"}
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-gray-900 px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {uploading === "portfolio" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {uploading === "portfolio"
                ? `Uploading ${portfolioUploadingCount || ""}`.trim()
                : "Add photos"}
            </button>
          </div>

          {photos.length > 0 || uploading === "portfolio" ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((photo) => (
                <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-xl bg-gray-100">
                  <Image src={photo.storage_url} alt="Portfolio" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(photo.id)}
                    aria-label="Delete portfolio photo"
                    className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-black/60 text-white opacity-100 transition-opacity hover:bg-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {uploadSkeletons.map((_, index) => (
                <div
                  key={`uploading-${index}`}
                  className="aspect-square overflow-hidden rounded-xl border border-gray-100 bg-gray-100"
                >
                  <div className="h-full w-full animate-pulse bg-gradient-to-br from-gray-100 via-gray-200 to-gray-100" />
                </div>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => portfolioInputRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-gray-200 py-10 text-center transition-colors hover:border-gray-300"
            >
              <ImageIcon className="h-8 w-8 text-gray-400" />
              <p className="mt-2 text-sm text-gray-500">Upload your best work</p>
              <p className="text-xs text-gray-400">At least 3 photos required</p>
            </button>
          )}
        </div>
        )}

        {showLocation && (
        /* ── Location ── */
        <div className="border-t border-gray-100 pt-5">
          <div className="mb-4 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <p className="text-sm font-medium text-gray-900">Location</p>
          </div>
          <div className="space-y-4">
            <AddressInput
              name="salon_address"
              neighbourhoodName="salon_neighbourhood"
              latName="salon_lat"
              lngName="salon_lng"
              required
              defaultValue={provider.salon_address_full ?? ""}
              defaultNeighbourhood={provider.salon_neighbourhood ?? ""}
              defaultLat={provider.salon_lat}
              defaultLng={provider.salon_lng}
            />
            {showOptionalLocation && (
              <>
                <input type="hidden" name="location_optional_present" value="1" />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-900">Parking note <span className="font-normal text-gray-400">(optional)</span></label>
                  <input name="parking_note" type="text" defaultValue={provider.parking_note ?? ""} className={inputClass} placeholder="e.g. Free street parking" />
                </div>

                <label className="flex cursor-pointer items-center gap-3" htmlFor="home_visits">
                  <div className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${homeVisits ? "bg-gray-900" : "bg-gray-200"}`}>
                    <input type="checkbox" id="home_visits" name="home_visits" checked={homeVisits} onChange={(e) => setHomeVisits(e.target.checked)} className="sr-only" />
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${homeVisits ? "left-[22px]" : "left-0.5"}`} />
                  </div>
                  <span className="text-sm font-medium text-gray-900">I offer home visits</span>
                </label>

                {homeVisits && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-4">
                    <TravelPricingTiers name="travel_tiers" />
                    <input type="hidden" name="home_visit_radius" value={provider.home_visit_radius_miles ?? 20} />
                    <input type="hidden" name="home_visit_surcharge" value={provider.home_visit_surcharge ?? 0} />
                  </motion.div>
                )}
              </>
            )}
          </div>
        </div>
        )}

        {/* ── Save ── */}
        <button
          type="submit"
          disabled={saving}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-50 min-h-[44px]"
        >
          {saving ? (
            isSetup ? "Saving..." : "Saving..."
          ) : isSetup && provider.portfolio_photos.length < 3 ? (
            saved ? (
              <>
                <Check className="h-4 w-4" /> Saved
              </>
            ) : (
              "Save profile"
            )
          ) : isSetup ? (
            <>
              Next: services
              <ArrowRight className="h-4 w-4" />
            </>
          ) : saved ? (
            <>
              <Check className="h-4 w-4" /> Saved
            </>
          ) : (
            "Save changes"
          )}
        </button>
      </form>
    </motion.div>
  );
}
