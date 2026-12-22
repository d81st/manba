import { BookOpen, CircleHelp, type LucideIcon, ScrollText, SearchX } from "lucide-react";
import Link from "next/link";
import { getMessages } from "@/shared/i18n";
import { Motif } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";
import { type ClaimLink, type Verdict, VERDICTS } from "../claims.types";

const t = getMessages().claims;

export const VERDICT_ICONS: Record<Verdict, LucideIcon> = { quran: BookOpen, hadith: ScrollText, mixed: CircleHelp, absent: SearchX };

export const claimPath = (slug: string, guess?: Verdict | "show") => `/claims/${slug}${guess ? `?guess=${guess}` : ""}`;

// A claim and the four places to guess. The buttons are plain links, so the
// page works before its scripts load.
export function ClaimQuestion({ claim, label, heading = "h2", className }: { claim: ClaimLink; label?: string; heading?: "h1" | "h2"; className?: string }) {
  const Heading = heading;
  return (
    <section data-tint="work" data-claim={claim.slug} className={cn("relative isolate overflow-hidden rounded-3xl bg-(--tint)/12 p-5 sm:p-8", className)}>
      <Motif name="scales" className="section-motif absolute end-0 top-0 -z-10 h-full w-3/4 text-(--tint) sm:w-1/2" />
      {label && <p className="mb-3 text-sm font-medium text-(--tint)">{label}</p>}
      <Heading className="max-w-3xl font-display text-2xl leading-snug font-semibold text-balance sm:text-4xl sm:leading-tight">
        <span className="block text-lg font-normal text-muted-foreground sm:text-xl">{t.lead}</span> {claim.claim}?
      </Heading>
      <p className="mt-5 text-sm text-muted-foreground">{t.where}</p>
      <ul className="mt-2 grid gap-2 min-[26rem]:grid-cols-2 lg:grid-cols-4">
        {VERDICTS.map((verdict) => {
          const Icon = VERDICT_ICONS[verdict];
          return (
            <li key={verdict}>
              <Link
                href={claimPath(claim.slug, verdict)}
                className="flex h-full min-h-14 items-center gap-3 rounded-2xl border-2 border-transparent bg-card px-4 py-2.5 font-medium text-foreground no-underline shadow-sm transition hover:-translate-y-0.5 hover:border-(--tint)"
              >
                <Icon className="size-5 shrink-0 text-(--tint)" aria-hidden />
                {t.guesses[verdict]}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm">
        <Link href={claimPath(claim.slug, "show")} className="text-muted-foreground">
          {t.show}
        </Link>
      </p>
    </section>
  );
}
