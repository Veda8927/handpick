import { describe, expect, it } from "vitest";

import {
  MISSING_COVER_MIGRATION_MESSAGE,
  formatCoverPhotoPersistenceError,
  normalizePortfolioCategory,
} from "./upload-helpers";

describe("normalizePortfolioCategory", () => {
  it("falls back to other for invalid categories", () => {
    expect(normalizePortfolioCategory("portfolio")).toBe("other");
  });

  it("preserves valid categories", () => {
    expect(normalizePortfolioCategory("color")).toBe("color");
    expect(normalizePortfolioCategory("events")).toBe("events");
  });
});

describe("formatCoverPhotoPersistenceError", () => {
  it("maps missing cover_url errors to the migration hint", () => {
    expect(
      formatCoverPhotoPersistenceError(
        'Could not find the "cover_url" column of "providers" in the schema cache'
      )
    ).toBe(MISSING_COVER_MIGRATION_MESSAGE);
  });

  it("preserves unrelated errors", () => {
    expect(formatCoverPhotoPersistenceError("Bucket not found")).toBe(
      "Bucket not found"
    );
  });
});
