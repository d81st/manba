import { getMessages } from "@/shared/i18n";
import type { QuoteRow, QuoteTranslation } from "../quote-pairs";
import { TranslationMark } from "./translation-mark";

const t = getMessages().translations;

// Every Arabic quotation of a text with its Russian and its English side by
// side, on a press: in the text itself only the Russian follows the Arabic.
export function QuotesTable({ rows }: { rows: QuoteRow[] }) {
  if (rows.length === 0) return null;
  return (
    <details className="group/quotes mt-2 text-sm" data-quotes>
      <summary className="min-h-7 cursor-pointer text-muted-foreground">
        {t.sideBySide} · {rows.length}
      </summary>
      <div className="mt-2 space-y-2 border-s-2 ps-3">
        {rows.some((r) => !r.en.by || (r.ru && !r.ru.by)) && <TranslationMark />}
        <ol className="divide-y">
          {rows.map(({ quote, ru, en }) => (
            <li key={quote} className="space-y-2 py-3">
              <p lang="ar" translate="no" dir="rtl" className="ar text-base leading-loose">
                {quote}
              </p>
              <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {ru && <Words translation={ru} language="ru" />}
                <Words translation={en} language="en" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </details>
  );
}

function Words({ translation, language }: { translation: QuoteTranslation; language: "ru" | "en" }) {
  return (
    <p lang={language} data-text>
      {translation.text}
      {translation.by && (
        <span className="text-muted-foreground" lang="ru">
          {" "}
          [{t.by.replace("{name}", translation.by)}]
        </span>
      )}
    </p>
  );
}
