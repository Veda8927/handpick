import type { PhotoCategory } from "@/lib/types/database";

const VALID_PORTFOLIO_CATEGORIES = new Set<PhotoCategory>([
  "cuts",
  "color",
  "curly",
  "braids",
  "events",
  "other",
]);

export const MISSING_COVER_MIGRATION_MESSAGE =
  "Cover photo upload failed because your database is missing migration 00005_names_and_cover.sql.";

export function normalizePortfolioCategory(
  value: FormDataEntryValue | null | undefined
): PhotoCategory {
  if (typeof value !== "string") return "other";

  return VALID_PORTFOLIO_CATEGORIES.has(value as PhotoCategory)
    ? (value as PhotoCategory)
    : "other";
}

export function formatCoverPhotoPersistenceError(message: string) {
  if (message.includes("cover_url")) {
    return MISSING_COVER_MIGRATION_MESSAGE;
  }

  return message;
}
