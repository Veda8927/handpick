"use client";

import { useState } from "react";
import { Plus, Trash2, AlertCircle } from "lucide-react";

export interface TravelTier {
  id: string;
  minDistance: number;
  maxDistance: number | null; // null = "and beyond"
  surcharge: number;
  isAvailable: boolean;
}

const DEFAULT_TIERS: TravelTier[] = [
  { id: "t1", minDistance: 0, maxDistance: 5, surcharge: 0, isAvailable: true },
  { id: "t2", minDistance: 5, maxDistance: 10, surcharge: 10, isAvailable: true },
  { id: "t3", minDistance: 10, maxDistance: 20, surcharge: 20, isAvailable: true },
];

interface TravelPricingTiersProps {
  name: string;
  defaultTiers?: TravelTier[];
  onChange?: (tiers: TravelTier[]) => void;
}

export default function TravelPricingTiers({ name, defaultTiers, onChange }: TravelPricingTiersProps) {
  const [tiers, setTiers] = useState<TravelTier[]>(defaultTiers ?? DEFAULT_TIERS);
  const [beyondRange, setBeyondRange] = useState(true); // show "beyond range unavailable"

  function updateTiers(updated: TravelTier[]) {
    setTiers(updated);
    onChange?.(updated);
  }

  function addTier() {
    const lastTier = tiers[tiers.length - 1];
    const newMin = lastTier ? (lastTier.maxDistance ?? lastTier.minDistance + 10) : 0;
    const newTier: TravelTier = {
      id: `t${Date.now()}`,
      minDistance: newMin,
      maxDistance: newMin + 10,
      surcharge: 0,
      isAvailable: true,
    };
    updateTiers([...tiers, newTier]);
  }

  function removeTier(id: string) {
    if (tiers.length <= 1) return;
    updateTiers(tiers.filter((t) => t.id !== id));
  }

  function updateTier(id: string, field: keyof TravelTier, value: number | boolean | null) {
    updateTiers(
      tiers.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    );
  }

  // Validate for overlapping ranges
  function hasOverlap(): boolean {
    for (let i = 0; i < tiers.length - 1; i++) {
      const current = tiers[i];
      const next = tiers[i + 1];
      if (current.maxDistance !== null && current.maxDistance > next.minDistance) {
        return true;
      }
    }
    return false;
  }

  const overlap = hasOverlap();

  return (
    <div>
      {/* Hidden JSON input for form submission */}
      <input type="hidden" name={name} value={JSON.stringify(tiers)} />

      <div className="space-y-3">
        {tiers.map((tier) => (
          <div
            key={tier.id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-[#FAFAFA] p-3.5 transition-colors"
          >
            {/* Distance range */}
            <div className="flex items-center gap-2 text-sm">
              <input
                type="number"
                min={0}
                value={tier.minDistance}
                onChange={(e) => updateTier(tier.id, "minDistance", Number(e.target.value))}
                className="h-9 w-16 rounded-lg border border-gray-200 bg-white px-2 text-center text-sm text-gray-900 focus:border-[#1a2332]/20 focus:outline-none"
              />
              <span className="text-gray-400">to</span>
              {tier.maxDistance !== null ? (
                <input
                  type="number"
                  min={tier.minDistance + 1}
                  value={tier.maxDistance}
                  onChange={(e) => updateTier(tier.id, "maxDistance", Number(e.target.value))}
                  className="h-9 w-16 rounded-lg border border-gray-200 bg-white px-2 text-center text-sm text-gray-900 focus:border-[#1a2332]/20 focus:outline-none"
                />
              ) : (
                <span className="text-gray-500">beyond</span>
              )}
              <span className="text-xs text-gray-400">mi</span>
            </div>

            {/* Arrow */}
            <span className="text-gray-400">&rarr;</span>

            {/* Surcharge */}
            <div className="flex items-center gap-1">
              <span className="text-sm text-gray-500">$</span>
              <input
                type="number"
                min={0}
                step={0.01}
                value={tier.surcharge}
                onChange={(e) => updateTier(tier.id, "surcharge", Number(e.target.value))}
                className="h-9 w-20 rounded-lg border border-gray-200 bg-white px-2 text-center text-sm text-gray-900 focus:border-[#1a2332]/20 focus:outline-none"
              />
            </div>

            {/* Remove */}
            {tiers.length > 1 && (
              <button
                type="button"
                onClick={() => removeTier(tier.id)}
                className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {overlap && (
        <div className="mt-2 flex items-center gap-2 text-xs text-amber-600">
          <AlertCircle className="h-3.5 w-3.5" />
          Distance ranges overlap. Please adjust.
        </div>
      )}

      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={addTier}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-900 transition-colors hover:text-gray-900/70"
        >
          <Plus className="h-3.5 w-3.5" /> Add tier
        </button>

        <label className="flex items-center gap-2 text-xs text-gray-500">
          <input
            type="checkbox"
            checked={beyondRange}
            onChange={(e) => setBeyondRange(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-gray-300 accent-[#1a2332]"
          />
          Unavailable beyond max range
        </label>
      </div>
    </div>
  );
}
