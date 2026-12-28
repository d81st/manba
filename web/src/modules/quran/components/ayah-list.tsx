import Link from "next/link";
import { cn } from "@/shared/ui/utils";
import type { ListedAyah } from "../quran.types";
import { AyahTranslations } from "./ayah-translations";

// Ayahs with their addresses; each address opens the ayah in the library. The
// translation stands under each (its translator is named once, above the first),
// the others open on request.
export function AyahList({
  ayahs,
  compact,
  muted,
  className,
  itemId,
}: {
  ayahs: ListedAyah[];
  compact?: boolean;
  muted?: boolean;
  className?: string;
  itemId?: (address: string) => string;
}) {
  const marked = ayahs.findIndex((a) => a.translation);
  return (
    <ol className={cn("border-t", className)}>
      {ayahs.map((ref, i) => (
        <li
          key={ref.address}
          id={itemId?.(ref.address)}
          className="flex scroll-mt-4 flex-col gap-1 border-b py-3 target:border-primary target:ring-2 target:ring-ring/40 sm:flex-row sm:items-baseline sm:gap-4"
        >
          <Link
            href={`/quran/${ref.sura}#${ref.sura}-${ref.ayah}`}
            className="min-w-24 shrink-0 text-xs tabular-nums text-muted-foreground no-underline"
          >
            {ref.sura}:{ref.ayah}
            <span className="block">{ref.suraName}</span>
          </Link>
          <div className={cn("min-w-0 flex-1 space-y-3", muted && "text-muted-foreground")}>
            <p className={cn("quran leading-[2.2]", compact ? "text-xl" : "text-2xl")} lang="ar" translate="no" dir="rtl">
              {ref.text}
            </p>
            <AyahTranslations ayah={ref} marked={i === marked} compact={compact} />
          </div>
        </li>
      ))}
    </ol>
  );
}
