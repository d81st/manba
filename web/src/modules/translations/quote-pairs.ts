import { getMessages } from "@/shared/i18n";

// The translation of a quotation. "by": the translator, where it is taken from a
// published translation (an ayah); without it the translation is a working one.
export type QuoteTranslation = { text: string; by: string | null };

// A quotation of a text with its translations side by side.
export type QuoteRow = { quote: string; ru: QuoteTranslation | null; en: QuoteTranslation };

// The quotations that have an English translation, in the order of the text.
export function quoteRows(quotes: string[], ru: Record<string, QuoteTranslation>, en: Record<string, QuoteTranslation>): QuoteRow[] {
  return quotes.flatMap((quote) => (Object.hasOwn(en, quote) ? [{ quote, ru: Object.hasOwn(ru, quote) ? ru[quote] : null, en: en[quote] }] : []));
}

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
