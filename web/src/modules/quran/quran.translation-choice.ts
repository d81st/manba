// Which Russian translations the reader wants under the ayahs. The cookie holds
// their keys joined by commas, or "none".
export const TRANSLATIONS_COOKIE = "quran_translations";
export const NO_TRANSLATIONS = "none";

// "quran.ru.rwwad-1-0-1" -> "rwwad": the choice outlives an update of the version.
export function translationKey(versionId: string) {
  return versionId.split(".")[2].split("-")[0];
}

// The chosen ones in the order of "available"; without a choice, the first.
export function chosenTranslations<T extends { key: string }>(available: T[], cookie: string | undefined): T[] {
  if (cookie === NO_TRANSLATIONS) return [];
  const keys = new Set(cookie?.split(","));
  const chosen = available.filter((tr) => keys.has(tr.key));
  return chosen.length ? chosen : available.slice(0, 1);
}

// The cookie after a press on one of them.
export function toggledTranslations(available: { key: string }[], chosen: { key: string }[], key: string): string {
  const on = new Set(chosen.map((tr) => tr.key));
  if (!on.delete(key)) on.add(key);
  return available.filter((tr) => on.has(tr.key)).map((tr) => tr.key).join(",") || NO_TRANSLATIONS;
}

export function isTranslationsChoice(value: unknown): value is string {
  return typeof value === "string" && value.length <= 200 && /^[a-z0-9_]+(,[a-z0-9_]+)*$/.test(value);
}
