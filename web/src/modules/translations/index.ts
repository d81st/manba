// Public entry of the translations module: the mark that says whose translation
// a reader sees, and the page listing all of them. Database access is in
// "@/modules/translations/server".
export { QuotesMark } from "./components/quotes-mark";
export { QuotesTable } from "./components/quotes-table";
export { markText, TranslationMark } from "./components/translation-mark";
export { SourceCard } from "./components/source-card";
export { hasWorking, type QuoteRow, quoteRows, type QuoteTranslation, withQuoteTranslations } from "./quote-pairs";
export type * from "./translations.types";
