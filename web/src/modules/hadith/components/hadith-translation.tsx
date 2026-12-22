import { TranslationMark } from "@/modules/translations";
import { getMessages } from "@/shared/i18n";
import { highlightPlain } from "@/shared/addresses/quran-query";
import { cn } from "@/shared/ui/utils";
import type { HadithTranslationText as Translation } from "../hadith.types";

const t = getMessages().hadith.translation;

// Below this share the words of our text visibly differ from the translated one.
const CLOSE = 0.97;

// A hadith's translation exactly as its source prints it, with a link to the
// place there, under the mark that says whose it is. "words": words of a search to mark.
export function HadithTranslation({
  translation,
  words = [],
  className,
}: {
  translation: Translation;
  words?: string[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <TranslationMark by={translation.url ? "HadeethEnc.com" : null} />
      <p data-text className="leading-relaxed whitespace-pre-line" lang="ru">
        {words.length
          ? highlightPlain(translation.text, words).map((piece, i) =>
              piece.match ? (
                <mark key={i} className="rounded bg-highlight text-inherit">
                  {piece.text}
                </mark>
              ) : (
                piece.text
              ),
            )
          : translation.text}
      </p>
      {translation.note && (
        <p className="border-s-2 ps-3 text-sm text-muted-foreground" lang="ru">
          {t.note}: {translation.note}
        </p>
      )}
      {(translation.url || translation.share < CLOSE) && (
        <p className="text-xs text-muted-foreground">
          {translation.url && (
            <a href={translation.url} target="_blank" rel="noreferrer">
              {t.open}
            </a>
          )}
          {translation.share < CLOSE && (
            <span title={t.closeHint}> · {t.close.replace("{share}", String(Math.round(translation.share * 100)))}</span>
          )}
        </p>
      )}
    </div>
  );
}
