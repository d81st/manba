import { TranslationMark } from "@/modules/translations";
import { activeLocale, getMessages } from "@/shared/i18n";
import { highlightPlain } from "@/shared/addresses/quran-query";
import { cn } from "@/shared/ui/utils";
import type { HadithTranslationText as Translation } from "../hadith.types";

const t = getMessages().hadith.translation;

// Below this share the words of our text visibly differ from the translated one.
const CLOSE = 0.97;

// A hadith's translation exactly as its source prints it, with a link to the
// place there, under the mark that says whose it is; the other language stands
// beside it where the column is wide enough, else below. "words": words of a
// search to mark. "folded": a very long text is cut, the page of the hadith has it whole.
export function HadithTranslation({
  translation,
  words = [],
  folded = false,
  className,
}: {
  translation: Translation;
  words?: string[];
  folded?: boolean;
  className?: string;
}) {
  const { other } = translation;
  if (!other) return <One translation={translation} words={words} folded={folded} className={className} />;
  const [first, second] = other.language === activeLocale() ? [other, translation] : [translation, other];
  return (
    <div className={cn("@container", className)}>
      <div className="space-y-4 @2xl:grid @2xl:grid-cols-2 @2xl:gap-6 @2xl:space-y-0">
        <One translation={first} words={words} folded={folded} />
        <One translation={second} words={words} folded={folded} className="@max-2xl:border-t @max-2xl:pt-3" />
      </div>
    </div>
  );
}

function One({ translation, words, folded, className }: { translation: Translation; words: string[]; folded: boolean; className?: string }) {
  const { language } = translation;
  return (
    <div className={cn("space-y-1.5", className)} data-language={language}>
      <TranslationMark by={translation.url ? "HadeethEnc.com" : null} language={language} />
      <p data-text className={cn("leading-relaxed whitespace-pre-line", folded && "line-clamp-[16]")} lang={language}>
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
        <p className="border-s-2 ps-3 text-sm text-muted-foreground" lang={language}>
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
