import { Check } from "lucide-react";
import { Fragment } from "react";
import { getMessages, type Locale } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import { toggledTranslations } from "../quran.translation-choice";
import type { TranslationInfo } from "../quran.types";
import { chooseTranslations } from "../server/translations.actions";

const t = getMessages().quran.translation;

// Each press turns one translation on or off; the choice is kept in a cookie.
export function TranslationPicker({ available, chosen }: { available: TranslationInfo[]; chosen: TranslationInfo[] }) {
  return (
    <form action={chooseTranslations} className="mt-1 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label={t.choose}>
      <span className="text-muted-foreground">{t.choose}:</span>
      {available.map((tr, i) => {
        const on = chosen.includes(tr);
        const button = (
          <button
            key={tr.id}
            name="translations"
            value={toggledTranslations(available, chosen, tr.key)}
            aria-pressed={on}
            lang={tr.language}
            title={tr.versionTitle}
            className={cn(
              "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border px-3 focus-visible:ring-2 focus-visible:ring-ring",
              on ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {on && <Check className="size-3.5" aria-hidden />}
            {tr.name}
          </button>
        );
        // Each language starts its own line, with its name.
        if (tr.language === available[i - 1]?.language) return button;
        return (
          <Fragment key={tr.id}>
            <span className="basis-full text-xs text-muted-foreground">{t.languages[tr.language as Locale]}</span>
            {button}
          </Fragment>
        );
      })}
    </form>
  );
}
