"use client";

import { useState } from "react";
import { Lock, Eye, EyeOff, Check, X } from "lucide-react";

const REQUIRED_RULES = [
  { key: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
] as const;

const STRENGTH_RULES = [
  ...REQUIRED_RULES,
  { key: "letter", label: "Includes a letter", test: (p: string) => /[A-Za-z]/.test(p) },
  { key: "number", label: "Includes a number", test: (p: string) => /\d/.test(p) },
  { key: "mixed_case", label: "Uses upper and lower case", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
] as const;

function getStrength(password: string): { level: "none" | "weak" | "medium" | "strong"; score: number } {
  if (!password) return { level: "none", score: 0 };
  const passed = STRENGTH_RULES.filter((r) => r.test(password)).length;
  if (passed < 3) return { level: "weak", score: Math.max(passed, 1) };
  if (passed === 3) return { level: "medium", score: passed };
  return { level: "strong", score: passed };
}

const STRENGTH_CONFIG = {
  none: { color: "bg-gray-200", text: "", textColor: "" },
  weak: { color: "bg-red-400", text: "Weak", textColor: "text-red-500" },
  medium: { color: "bg-amber-400", text: "Medium", textColor: "text-amber-600" },
  strong: { color: "bg-emerald-400", text: "Strong", textColor: "text-emerald-600" },
} as const;

interface PasswordInputProps {
  id?: string;
  name: string;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  onChange?: (password: string, isValid: boolean) => void;
}

export default function PasswordInput({
  id,
  name,
  autoComplete = "new-password",
  placeholder = "Create a password",
  required,
  ariaInvalid,
  ariaDescribedBy,
  onChange,
}: PasswordInputProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  const strength = getStrength(password);
  const requiredPassed = REQUIRED_RULES.every((r) => r.test(password));
  const config = STRENGTH_CONFIG[strength.level];

  function handleChange(value: string) {
    setPassword(value);
    const valid = REQUIRED_RULES.every((r) => r.test(value));
    onChange?.(value, valid);
  }

  return (
    <div>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          id={id}
          name={name}
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required={required}
          minLength={8}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          className={`h-12 w-full rounded-xl border bg-[#FAFAFA] pl-10 pr-11 text-[14px] text-[#1a2332] placeholder:text-[#9CA3AF] transition-colors duration-200 focus:bg-white focus:outline-none ${
            requiredPassed && password.length > 0
              ? "border-emerald-300"
              : password.length > 0 && !requiredPassed
                ? "border-gray-300"
                : "border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          }`}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] transition-colors duration-200 hover:text-[#6B7280] min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <p className="mt-1.5 text-[11px] leading-relaxed text-[#9CA3AF]">
        Use at least 8 characters. Add numbers and mixed case for a stronger password.
      </p>

      {/* Strength bar + rules (show when focused or has content) */}
      {(focused || password.length > 0) && (
        <div className="mt-3 space-y-3">
          {/* Strength meter */}
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1">
              {STRENGTH_RULES.map((rule, i) => (
                <div
                  key={rule.key}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                    i < strength.score ? config.color : "bg-gray-100"
                  }`}
                />
              ))}
            </div>
            {strength.level !== "none" && (
              <span className={`text-[11px] font-semibold ${config.textColor}`}>
                {config.text}
              </span>
            )}
          </div>

          {/* Rules checklist */}
          <div className="grid grid-cols-1 gap-1">
            {STRENGTH_RULES.map((rule) => {
              const passed = rule.test(password);
              return (
                <div key={rule.key} className="flex items-center gap-2">
                  {passed ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <X className="h-3 w-3 text-[#9CA3AF]" />
                  )}
                  <span className={`text-[11px] ${passed ? "text-emerald-600" : "text-[#9CA3AF]"}`}>
                    {rule.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
