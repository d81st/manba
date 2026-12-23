import { TranslationMark } from "@/modules/translations";
import { activeLocale, getMessages } from "@/shared/i18n";
import { latinKey, plainKey } from "@/shared/text/plain-key";
import { highlightPlain } from "@/shared/addresses/quran-query";
import { cn } from "@/shared/ui/utils";
import { inLanguage } from "../hadith.translation";
import type { HadithTranslationText as Translation } from "../hadith.types";

const t = getMessages().hadith.translation;

// Below this share the words of our text visibly differ from the translated one.
const CLOSE = 0.97;

// A hadith's translation exactly as its source prints it, with a link to the
// place there, under the mark that says whose it is: the one in the language of
// the site, the other language on a press. "words": words of a search to mark,
// "found": their language, which then comes first. "folded": a very long text is cut, the page of the hadith has it whole.
export function HadithTranslation({
  translation,
  words = [],
  found,
  folded = false,
  className,
}: {
  translation: Translation;
  words?: string[];
  found?: "ru" | "en";
  folded?: boolean;
  className?: string;
}) {
  const [first, second] = inLanguage(translation, found ?? activeLocale());
  if (!second) return <One translation={first} words={words} folded={folded} className={className} />;
  return (
    <div className={cn("space-y-2", className)}>
      <One translation={first} words={words} folded={folded} />
      <details data-other-language>
        <summary className="min-h-7 cursor-pointer text-xs text-muted-foreground">{t.other[second.language]}</summary>
        <One translation={second} words={[]} folded={folded} className="mt-1 border-s-2 ps-3" />
      </details>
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
          ? highlightPlain(translation.text, words, language === "en" ? latinKey : plainKey).map((piece, i) =>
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
