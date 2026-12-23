import { BookCheck, PencilLine } from "lucide-react";
import Link from "next/link";
import { activeLocale, getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";

const t = getMessages().translations;

// Who made the translation beside it. "by": the translator or the publisher of
// a published one; without it the translation is the project's working one.
// The two differ in words, icon, color and border, not in color alone.
// "language": named in the mark where it is not the language of the interface.
export function TranslationMark({ by, language, className }: { by?: string | null; language?: "ru" | "en"; className?: string }) {
  const Icon = by ? BookCheck : PencilLine;
  return (
    <Link
      href={by ? "/translations#published" : "/translations#working"}
      title={by ? t.publishedHint : t.workingHint}
      data-translation={by ? "published" : "working"}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs leading-5 font-medium no-underline",
        by
          ? "border-primary/40 bg-primary/8 text-foreground hover:bg-primary/15"
          : "border-dashed border-(--tint-encyclopedia) bg-(--tint-encyclopedia)/10 text-foreground hover:bg-(--tint-encyclopedia)/20",
        className,
      )}
    >
      <Icon className={cn("size-3.5 shrink-0", by ? "text-primary" : "text-(--tint-encyclopedia)")} aria-hidden />
      <span>
        {markText(by)}
        {language && language !== activeLocale() && ` · ${t.languages[language]}`}
      </span>
    </Link>
  );
}

// The words of the mark, for a document that has no links and icons.
export function markText(by?: string | null): string {
  return by ? `${t.published} · ${by}` : `${t.working} · ${t.unchecked}`;
}
