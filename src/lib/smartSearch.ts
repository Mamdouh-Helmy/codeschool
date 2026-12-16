/**
 * Normalizes Arabic and English text for forgiving, fast client-side search.
 * Handles Alef variants, Teh Marbuta, Alef Maksura, Arabic diacritics, and case folding.
 */
export function normalizeSearchText(input: string): string {
  if (!input) return "";
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // Remove Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks whether all search tokens appear across the provided candidate fields.
 */
export function matchesSmartSearch(
  query: string,
  fields: Array<string | number | undefined | null>,
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const haystack = normalizeSearchText(
    fields
      .filter((f) => f !== undefined && f !== null)
      .map((f) => String(f))
      .join(" "),
  );

  const tokens = normalizedQuery.split(" ").filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}
