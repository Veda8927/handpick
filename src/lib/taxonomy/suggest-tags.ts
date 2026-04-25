import type { ServiceTag } from "./types";
import { MAX_TAGS_PER_SERVICE } from "./types";

/**
 * Suggests up to MAX_TAGS_PER_SERVICE global tags for a service name
 * by keyword-matching the name against each tag's label and synonyms.
 * Pure function — easy to unit test.
 *
 * Matching rules:
 *   - case-insensitive
 *   - whole-word match preferred (bounded by non-letters/digits)
 *   - longer synonym wins over shorter when both match, so "taper fade"
 *     picks the "fade" tag once (not twice) and "balayage highlights"
 *     ranks balayage above highlights.
 */
export function suggestTags(serviceName: string, tags: ServiceTag[]): ServiceTag[] {
  const hay = normalize(serviceName);
  if (!hay) return [];

  const scored: Array<{ tag: ServiceTag; score: number }> = [];

  for (const tag of tags) {
    if (!tag.active) continue;
    const candidates = [tag.label, ...tag.synonyms];
    let best = 0;
    for (const needle of candidates) {
      const n = normalize(needle);
      if (!n) continue;
      if (!wordMatch(hay, n)) continue;
      // Longer match = higher score so multi-word synonyms win.
      if (n.length > best) best = n.length;
    }
    if (best > 0) scored.push({ tag, score: best });
  }

  scored.sort((a, b) => b.score - a.score || a.tag.sort_order - b.tag.sort_order);
  return scored.slice(0, MAX_TAGS_PER_SERVICE).map((s) => s.tag);
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

function wordMatch(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const h = ` ${haystack} `;
  const n = ` ${needle} `;
  if (h.includes(n)) return true;
  // Fallback: startsWith / endsWith the whole string
  return haystack === needle || haystack.startsWith(needle + " ") || haystack.endsWith(" " + needle);
}
