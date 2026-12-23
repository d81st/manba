import { getMessages } from "@/shared/i18n";

// The Russian of a quotation. "by": the translator, where it is taken from a
// published translation (an ayah); without it the translation is a working one.
export type QuoteTranslation = { text: string; by: string | null };

// The Russian of an Arabic quotation right after it: «عربي» — «по-русски». An
// ayah names its translator there. A quotation without a translation stays as it is.
export function withQuoteTranslations(text: string, translations: Record<string, QuoteTranslation>): string {
  return text.replace(/«([^«»]+)»/g, (whole, quote: string) => {
    const translation = Object.hasOwn(translations, quote) ? translations[quote] : undefined;
    if (!translation) return whole;
    const by = translation.by ? ` [${getMessages().translations.by.replace("{name}", translation.by.replaceAll("«", "„").replaceAll("»", "“"))}]` : "";
    return `${whole} — «${translation.text}»${by}`;
  });
}

// Whether some of them are the site's own: the text then needs its mark.
export const hasWorking = (translations: Record<string, QuoteTranslation>) => Object.values(translations).some((t) => !t.by);
