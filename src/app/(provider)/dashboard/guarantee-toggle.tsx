"use client";

import { useState } from "react";
import { Shield } from "lucide-react";
import { toggleSatisfactionGuarantee } from "./guarantee/actions";

interface GuaranteeToggleProps {
  active: boolean;
  hasEnoughPhotos: boolean;
  photoCount: number;
}

export default function GuaranteeToggle({ active, hasEnoughPhotos, photoCount }: GuaranteeToggleProps) {
  const [isActive, setIsActive] = useState(active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    setSaving(true);
    setError(null);
    const newState = !isActive;
    const result = await toggleSatisfactionGuarantee(newState);
    if (result?.error) { setError(result.error); } else { setIsActive(newState); }
    setSaving(false);
  }

  return (
    <div className="border-l border-gray-200 pl-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive ? "bg-[#F2F8F4]" : "bg-gray-50"}`}>
            <Shield className={`h-4 w-4 ${isActive ? "text-emerald-600" : "text-gray-400"}`} />
          </div>
          <div>
            <h3
              className="text-lg font-semibold tracking-[-0.02em] text-gray-900"
            >
              Risk-free guarantee
            </h3>
            <p className="mt-1 text-sm leading-[1.7] text-gray-500">
              First-time customers can flag dissatisfaction after their visit
            </p>
            {!hasEnoughPhotos && (
              <p className="mt-2 text-xs text-amber-600">Requires 5+ portfolio photos ({photoCount} uploaded)</p>
            )}
          </div>
        </div>
        <button
          onClick={handleToggle}
          disabled={saving || (!isActive && !hasEnoughPhotos)}
          title={
            !isActive && !hasEnoughPhotos
              ? `Upload at least 5 portfolio photos to enable (${photoCount}/5)`
              : undefined
          }
          aria-disabled={saving || (!isActive && !hasEnoughPhotos)}
          className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
            isActive ? "bg-emerald-500" : "bg-[#E5E7EB]"
          } ${
            saving || (!isActive && !hasEnoughPhotos)
              ? "cursor-not-allowed opacity-50 ring-1 ring-gray-200"
              : "cursor-pointer"
          }`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isActive ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
