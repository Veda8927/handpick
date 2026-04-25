"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Phone, Check } from "lucide-react";

const COUNTRIES = [
  { code: "US", dial: "+1", name: "United States", format: "(###) ###-####", maxDigits: 10 },
  { code: "CA", dial: "+1", name: "Canada", format: "(###) ###-####", maxDigits: 10 },
  { code: "GB", dial: "+44", name: "United Kingdom", format: "#### ######", maxDigits: 10 },
  { code: "AU", dial: "+61", name: "Australia", format: "### ### ###", maxDigits: 9 },
  { code: "IN", dial: "+91", name: "India", format: "##### #####", maxDigits: 10 },
  { code: "DE", dial: "+49", name: "Germany", format: "### ########", maxDigits: 11 },
  { code: "FR", dial: "+33", name: "France", format: "# ## ## ## ##", maxDigits: 9 },
  { code: "MX", dial: "+52", name: "Mexico", format: "## #### ####", maxDigits: 10 },
  { code: "BR", dial: "+55", name: "Brazil", format: "## #####-####", maxDigits: 11 },
  { code: "JP", dial: "+81", name: "Japan", format: "##-####-####", maxDigits: 10 },
] as const;

type Country = (typeof COUNTRIES)[number];

function formatPhone(digits: string, format: string): string {
  let result = "";
  let digitIdx = 0;
  for (const char of format) {
    if (digitIdx >= digits.length) break;
    if (char === "#") {
      result += digits[digitIdx];
      digitIdx++;
    } else {
      result += char;
    }
  }
  return result;
}

function stripNonDigits(value: string): string {
  return value.replace(/\D/g, "");
}

interface PhoneInputProps {
  name: string;
  required?: boolean;
  defaultValue?: string;
  onChange?: (fullNumber: string, isValid: boolean) => void;
}

export default function PhoneInput({ name, required, defaultValue, onChange }: PhoneInputProps) {
  const [country, setCountry] = useState<Country>(COUNTRIES[0]);
  const [digits, setDigits] = useState(() => stripNonDigits(defaultValue ?? ""));
  const [showDropdown, setShowDropdown] = useState(false);
  const [touched, setTouched] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const formatted = formatPhone(digits, country.format);
  const isValid = digits.length === country.maxDigits;
  const fullNumber = `${country.dial}${digits}`;
  const showError = touched && !isValid && digits.length > 0;

  useEffect(() => {
    onChange?.(fullNumber, isValid);
  }, [fullNumber, isValid, onChange]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    if (showDropdown) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showDropdown]);

  function handleInput(value: string) {
    const raw = stripNonDigits(value);
    if (raw.length <= country.maxDigits) {
      setDigits(raw);
    }
  }

  return (
    <div>
      {/* Hidden input for form submission */}
      <input type="hidden" name={name} value={fullNumber} />

      <div className="flex gap-2">
        {/* Country selector */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className={`flex h-12 items-center gap-1.5 rounded-xl border bg-[#FAFAFA] px-3 text-[14px] transition-colors duration-200 min-w-[90px] ${
              showDropdown ? "border-[#1a2332]/20 bg-white" : "border-gray-200"
            }`}
          >
            <span className="text-[13px]">{country.code}</span>
            <span className="text-[13px] text-[#6B7280]">{country.dial}</span>
            <ChevronDown className="h-3 w-3 text-[#9CA3AF]" />
          </button>

          {showDropdown && (
            <div className="absolute left-0 top-full z-50 mt-1 max-h-[240px] w-[260px] overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
              {COUNTRIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => { setCountry(c); setShowDropdown(false); setDigits(""); }}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-[#FAFAFA] ${
                    country.code === c.code ? "bg-[#1a2332]/5 font-medium" : ""
                  }`}
                >
                  <span className="w-8 shrink-0 font-medium text-[#1a2332]">{c.code}</span>
                  <span className="flex-1 text-[#6B7280]">{c.name}</span>
                  <span className="text-[#9CA3AF]">{c.dial}</span>
                  {country.code === c.code && <Check className="h-3.5 w-3.5 text-[#1a2332]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Phone number input */}
        <div className="relative flex-1">
          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="tel"
            value={formatted}
            onChange={(e) => handleInput(e.target.value)}
            onBlur={() => setTouched(true)}
            required={required}
            placeholder={country.format.replace(/#/g, "0")}
            className={`h-12 w-full rounded-xl border bg-[#FAFAFA] pl-10 pr-4 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:bg-white focus:outline-none ${
              showError
                ? "border-red-300 focus:border-red-400"
                : "border-gray-200 focus:border-[#1a2332]/20"
            }`}
          />
        </div>
      </div>

      {showError && (
        <p className="mt-1.5 text-[12px] text-red-500">
          Enter a valid {country.name} phone number ({country.maxDigits} digits)
        </p>
      )}
    </div>
  );
}
