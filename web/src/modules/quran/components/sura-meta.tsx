import { getMessages, plural } from "@/shared/i18n";
import type { SuraSummary } from "../quran.types";
import { cn } from "@/shared/ui/utils";

const t = getMessages().quran;

// "286 аятов · мединская (по традиции)"; the list states the basis once instead.
export function SuraMeta({
  sura,
  showBasis = true,
  className,
}: {
  sura: SuraSummary;
  showBasis?: boolean;
  className?: string;
}) {
  const place = sura.revelationPlace as keyof typeof t.revelationPlace | null;
  return (
    <span className={cn("text-muted-foreground", className)}>
      {plural(sura.ayahs, t.ayahs)}
      {place && t.revelationPlace[place] && (
        <>
          {" · "}
          {t.revelationPlace[place]}
          {showBasis && ` (${t.byTradition})`}
        </>
      )}
    </span>
  );
}

const LONGEST = 286; // al-Baqara

// How long the sura is beside the others, in the color of its traditional
// place of revelation (the words are in SuraMeta). The square root keeps the
// short suras visible.
export function SuraLength({ sura }: { sura: SuraSummary }) {
  const color = sura.revelationPlace === "meccan" ? "var(--map-meccan)" : sura.revelationPlace === "medinan" ? "var(--map-medinan)" : "var(--border)";
  return (
    <span aria-hidden className="mt-0.5 block h-1 w-full max-w-36 rounded-full bg-muted">
      <span className="block h-full rounded-full" style={{ width: `${Math.round(Math.sqrt(sura.ayahs / LONGEST) * 100)}%`, background: color }} />
    </span>
  );
}
