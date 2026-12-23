import { TranslationMark } from "@/modules/translations";
import { getMessages } from "@/shared/i18n";

const t = getMessages().translations;

// Under a text whose Arabic quotations have their translation beside them: whose it is.
export function QuotesMark() {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      {t.ofQuotes}: <TranslationMark />
    </p>
  );
}
