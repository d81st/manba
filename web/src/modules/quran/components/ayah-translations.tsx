import { TranslationMark } from "@/modules/translations";
import { getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import type { AyahTranslation, ListedAyah } from "../quran.types";
import { TranslationText } from "./translation-text";

const t = getMessages().quran.translation;

// The translation under an ayah of a list, and the others behind a press: a
// reader can see where the translators differ. "marked": name the translator.
export function AyahTranslations({ ayah, marked = true, compact }: { ayah: Pick<ListedAyah, "translation" | "others">; marked?: boolean; compact?: boolean }) {
  if (!ayah.translation) return null;
  return (
    <div className={cn("space-y-1.5", compact && "text-sm")}>
      <One translation={ayah.translation} marked={marked} />
      {ayah.others.length > 0 && (
        <details>
          <summary className="min-h-7 cursor-pointer text-xs text-muted-foreground">
            {t.others}: {ayah.others.map((o) => o.by).join(", ")}
          </summary>
          <div className="mt-1 space-y-3 border-s-2 ps-3">
            {ayah.others.map((other) => (
              <div key={other.by} className="space-y-1">
                <One translation={other} marked />
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function One({ translation, marked }: { translation: AyahTranslation; marked: boolean }) {
  return (
    <>
      {marked && <TranslationMark by={translation.by} />}
      <p data-text className="leading-relaxed" lang={translation.language}>
        <TranslationText content={translation.content} />
      </p>
    </>
  );
}
