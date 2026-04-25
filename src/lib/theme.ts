/**
 * Handpick editorial theme - single source of truth
 *
 * Voice: warm, editorial, magazine-like. Carries the story intro + homepage
 * Playfair Display + DM Sans typography + #FFFFFF cream palette across the product.
 *
 * Usage:
 *   import { theme, SECTION_H, BODY } from "@/lib/theme";
 *   <h2 className={SECTION_H}>...
 */

// ─── Fonts ──────────────────────────────────────────────────────────
// UIUX.md forbids serif fonts. Both variables resolve to Inter via the
// `--font-display` / `--font-body` aliases set on <html> in layout.tsx.
export const fontDisplay =
  "var(--font-display), ui-sans-serif, system-ui, -apple-system, sans-serif";
export const fontBody =
  "var(--font-body), ui-sans-serif, system-ui, -apple-system, sans-serif";

// ─── Palette ────────────────────────────────────────────────────────
// Unified warm-white tonal system anchored by #1a2332 dark navy.
// No dark backgrounds anywhere - sections differentiate via pale gradients.
//
// #1B6CA8 is the PRIMARY BRAND BLUE - use for primary CTAs, links, and key actions.
// #1a2332 is the SECONDARY / TEXT color - use for headings, body text, and dark UI elements.
export const theme = {
  fontDisplay,
  fontBody,

  // Page backgrounds - single Moonlight tone, no section blocks
  bgPage: "#FFFFFF",       // Moonlight - the one page background
  bgCard: "#ffffff",        // card surface

  // Text
  textDark: "#1a2332",      // primary headings, high-emphasis text
  textBody: "#6B7280",      // body copy
  textMuted: "#888888",     // captions, secondary info
  textSubtle: "#4b5563",    // mid-emphasis (used sparingly)

  // Accents
  accentBlue: "#1B6CA8",    // primary/info
  accentPurple: "#5B4DA0",  // "new & verified" badge
  accentGreen: "#1D7A4F",   // trust / satisfaction guarantee

  // Borders
  borderSoft: "rgba(26, 35, 50, 0.08)", // navy at 8% - warmer than gray-200
} as const;

// ─── Typography classes ─────────────────────────────────────────────

// Page-level hero heading (h1) - largest, editorial
export const PAGE_H =
  "text-[42px] sm:text-[56px] md:text-[64px] font-semibold leading-[1.05] tracking-[-0.02em] text-[#1a2332]";

// Section-level heading (h2) - big editorial section title
export const SECTION_H =
  "text-[32px] md:text-[44px] font-semibold leading-[1.05] tracking-[-0.015em] text-[#1a2332]";

// Sub-section heading (h3) - card clusters, grouped content
export const SUB_H =
  "text-[22px] md:text-[26px] font-semibold leading-[1.2] tracking-[-0.01em] text-[#1a2332]";

// Card-title heading (h4) - inline cards, list items
export const CARD_H =
  "text-[17px] font-semibold text-[#1a2332]";

// Uppercase label / tag / eyebrow - buttons, badges, category tags
export const LABEL =
  "text-[11px] font-semibold uppercase tracking-[2px] text-[#1a2332]";

// Standard body paragraph
export const BODY =
  "text-[15px] md:text-[17px] font-normal leading-[1.7] text-[#6B7280]";

// Smaller body text (captions, card descriptions)
export const BODY_SM =
  "text-[14px] font-normal leading-[1.7] text-[#6B7280]";

// Muted caption (secondary info)
export const CAPTION =
  "text-[12px] text-[#888888]";

// ─── Surfaces ───────────────────────────────────────────────────────
// Standard card surface
export const CARD =
  "rounded-2xl border border-gray-200/60 bg-white transition-all";

// Hoverable card - lifts on hover
export const CARD_HOVER =
  "rounded-2xl border border-gray-200/60 bg-white transition-all hover:border-gray-300 hover:shadow-md hover:-translate-y-1 duration-300";

// Full-width page wrapper
export const PAGE_WRAPPER = "min-h-screen bg-[#FFFFFF]";

// ─── Animation tokens ────────────────────────────────────────────────
export const EASE_DEFAULT = [0.16, 1, 0.3, 1] as const;
export const DURATION_FAST = 0.2;
export const DURATION_DEFAULT = 0.3;
