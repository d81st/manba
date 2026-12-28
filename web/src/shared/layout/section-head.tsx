// The font of the Arabic word; the browser loads it only where it is used.
import "@fontsource/amiri-quran/arabic-400.css";
import { Lead } from "@/shared/ui/lead";
import { Motif } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";
import { LOOKS, type SectionName } from "./section-look";

// The top of a section's page: its title and introduction over the drawing
// and the color of the section. "nav" stands above the title, "action" beside
// it, "children" (a search form, filters) under the introduction.
export function SectionHead({
  section,
  title,
  lead,
  word,
  nav,
  action,
  children,
}: {
  section: SectionName;
  title: string;
  lead?: React.ReactNode;
  word?: string; // the Arabic title of a book or a sura, in place of the section's word
  nav?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const look = LOOKS[section];
  return (
    <header data-tint={look.tint} className={cn("relative isolate -mx-4 mb-6 overflow-hidden [&_input]:bg-card border-b-2 border-(--tint)/25 px-4 pb-6", nav ? "pt-1" : "pt-8")}>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-(--tint)/12 to-transparent" />
      <Motif name={look.motif} className="section-motif absolute end-0 top-0 -z-10 h-full max-h-64 w-3/4 text-(--tint) sm:w-1/2" />
      {nav}
      <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", nav && "mt-4")}>
        <h1 className="font-display text-3xl leading-tight font-semibold text-balance sm:text-4xl">{title}</h1>
        {action ?? (
          <span
            aria-hidden={word ? undefined : true}
            className={cn("quran text-(--tint)", word ? "text-4xl leading-loose text-balance" : "hidden text-5xl leading-none select-none sm:block")}
            lang="ar" translate="no"
            dir="rtl"
          >
            {word ?? look.word}
          </span>
        )}
      </div>
      {lead && <Lead className="mt-2">{lead}</Lead>}
      {children}
    </header>
  );
}
