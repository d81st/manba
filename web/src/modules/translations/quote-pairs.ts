// The Russian of an Arabic quotation right after it: «عربي» — «по-русски».
// A quotation without a translation stays as it is.
export function withQuoteTranslations(text: string, translations: Record<string, string>): string {
  return text.replace(/«([^«»]+)»/g, (whole, quote: string) => {
    const translation = Object.hasOwn(translations, quote) ? translations[quote] : undefined;
    return translation ? `${whole} — «${translation}»` : whole;
  });
}
