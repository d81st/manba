import type { Locale } from "@/shared/i18n/locale";

// Which translations the reader wants under the ayahs. The cookie holds
// their keys joined by commas, or "none".
export const TRANSLATIONS_COOKIE = "quran_translations";
export const NO_TRANSLATIONS = "none";

// "quran.ru.rwwad-1-0-1" -> "rwwad", "quran.en.rwwad-1-0-22" -> "en_rwwad": the
// choice outlives an update of the version.
export function translationKey(versionId: string) {
  const [, language, version] = versionId.split(".");
  const name = version.split("-")[0];
  return language === "ru" ? name : `${language}_${name}`;
}

// The translations in the language of the interface go first, the rest keep their order.
export function forLocale<T extends { language: string }>(available: T[], locale: Locale): T[] {
  return [...available.filter((tr) => tr.language === locale), ...available.filter((tr) => tr.language !== locale)];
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
