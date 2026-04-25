/**
 * Centralized specialty/category labels and portfolio photo categories.
 * Import from here instead of duplicating across files.
 */

export const SPECIALTY_LABELS: Record<string, string> = {
  cuts_styling: "Cuts & Styling",
  color: "Color",
  curly_textured: "Curly & Textured",
  braids_locs: "Braids & Locs",
  extensions: "Extensions",
  beard_grooming: "Beard & Grooming",
};

export const SPECIALTIES = [
  { value: "cuts_styling", label: "Cuts & Styling" },
  { value: "color", label: "Color" },
  { value: "curly_textured", label: "Curly & Textured" },
  { value: "braids_locs", label: "Braids & Locs" },
  { value: "extensions", label: "Extensions" },
  { value: "beard_grooming", label: "Beard & Grooming" },
] as const;

export const PHOTO_CATEGORY_LABELS: Record<string, string> = {
  cuts: "Cuts & Styling",
  color: "Color",
  curly: "Curly & Textured",
  braids: "Braids & Locs",
  events: "Events",
  other: "Other",
};

export const PHOTO_CATEGORIES = [
  { value: "cuts", label: "Cuts" },
  { value: "color", label: "Color" },
  { value: "curly", label: "Curly" },
  { value: "braids", label: "Braids" },
  { value: "events", label: "Events" },
  { value: "other", label: "Other" },
] as const;
