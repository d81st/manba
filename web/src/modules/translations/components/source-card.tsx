import { getMessages, plural } from "@/shared/i18n";
import type { TranslationSource } from "../translations.types";
import { TranslationMark } from "./translation-mark";

const t = getMessages().translations;

// One published translation: who made it, what it covers, its source and rights.
export function SourceCard({ source }: { source: TranslationSource }) {
  return (
    <li className="space-y-2 border-b py-4">
      <div className="flex flex-wrap items-center gap-2">
        <TranslationMark by={source.name} />
        <span className="text-sm text-muted-foreground">{t.languages[source.language as keyof typeof t.languages]}</span>
      </div>
      <p>{source.works.map((w) => `${w.title} — ${plural(w.texts, t.texts)}`).join("; ")}</p>
      <p className="text-sm text-muted-foreground">
        {t.source}:{" "}
        <a href={source.url} target="_blank" rel="noreferrer">
          {source.title}
        </a>
        . {t.license}: {source.license}.
      </p>
    </li>
  );
}
