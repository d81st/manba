import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Fragment, Suspense } from "react";
import { Motif, StarNumber } from "@/shared/ui/motif";
import { Page } from "@/shared/layout/page";
import { activeLocale, getMessages } from "@/shared/i18n";
import { bookPath } from "@/shared/addresses/book-query";
import { isDatabaseConfigured } from "@/shared/db";
import { PlaceRail } from "@/shared/layout/place-rail";
import { ScrollToHash } from "@/shared/layout/scroll-to-hash";
import { VideoList } from "@/modules/videos";
import { videosForAddresses } from "@/modules/videos/server";
import { DebateMentions } from "@/modules/debates";
import { debatesForAddresses } from "@/modules/debates/server";
import { getSura, listSuras } from "@/modules/quran/server";
import { TranslationMark } from "@/modules/translations";
import {
  AyahJump,
  chosenTranslations,
  forLocale,
  QuranNav,
  type Segment,
  SuraMeta,
  SuraStrip,
  type TranslationInfo,
  TranslationPicker,
  TRANSLATIONS_COOKIE,
  TranslationText,
} from "@/modules/quran";

// The commentary each ayah links to.
const TAFSIR = "tafsir_ibn_kathir";

const t = getMessages().quran;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function SuraPage({ params }: PageProps<"/quran/[sura]">) {
  return (
    <Page>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">{t.loading}</p>}>
        <SuraText params={params} />
      </Suspense>
    </Page>
  );
}

// The chosen translations of one text; the translator is named when there are several.
function Translations({ segment, chosen, className }: { segment: Segment; chosen: TranslationInfo[]; className: string }) {
  return chosen.map((tr) => {
    const content = segment.translations[tr.id];
    if (!content) return null;
    return (
      <p key={tr.id} className={className} lang={tr.language}>
        {chosen.length > 1 && <span className="me-2 text-xs font-medium text-muted-foreground">{tr.name}</span>}
        <TranslationText content={content} />
      </p>
    );
  });
}

async function SuraText({ params }: { params: PageProps<"/quran/[sura]">["params"] }) {
  await connection();
  const { sura: raw } = await params;
  const number = Number(raw);
  if (!/^\d+$/.test(raw) || number < 1 || number > 114) notFound();
  if (!isDatabaseConfigured()) return <p className="mt-8 text-destructive">{t.noDatabase}</p>;

  const [sura, suras] = await Promise.all([getSura(number), listSuras()]);
  if (!sura) notFound();
  const available = forLocale(sura.translations, activeLocale());
  const chosen = chosenTranslations(available, (await cookies()).get(TRANSLATIONS_COOKIE)?.value);
  const addresses = sura.segments.filter((s) => s.level !== "basmala").map((s) => s.address);
  const [videos, debates] = await Promise.all([videosForAddresses(addresses), debatesForAddresses(addresses)]);

  return (
    <>
      <QuranNav current="sura" />
      <header className="mt-4 flex flex-col gap-1">
        {/* The headpiece of a sura, as at its start in a mushaf. */}
        <div className="relative isolate mb-3 overflow-hidden rounded-xl border-4 border-double border-primary/50 bg-primary/8 px-4 py-6 text-center">
          <Motif name="khatam" className="absolute inset-y-0 start-0 -z-10 h-full w-1/3 text-primary opacity-35 mask-r-from-10%" />
          <Motif name="khatam" className="absolute inset-y-0 end-0 -z-10 h-full w-1/3 text-primary opacity-35 mask-l-from-10%" />
          <p className="quran text-5xl leading-normal text-primary sm:text-6xl" lang="ar" translate="no" dir="rtl">
            {sura.names.ar}
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold">
            {t.sura} {sura.number} · {sura.names.translit}
          </h1>
          <SuraMeta sura={sura} />
        </div>
        {available.length > 0 && <TranslationPicker available={available} chosen={chosen} />}
        {chosen.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {chosen.map((tr) => (
              <TranslationMark key={tr.id} by={tr.name} />
            ))}
          </div>
        )}
        {chosen.map(
          (tr) =>
            t.translation.cautions[tr.key] && (
              <p key={tr.id} role="note" className="mt-2 max-w-prose rounded-md border bg-card p-3 text-sm">
                {t.translation.cautions[tr.key]}
              </p>
            ),
        )}
      </header>

      <AyahJump sura={sura.number} ayahs={sura.ayahs} />
      <SuraStrip suras={suras} current={sura.number} />
      <PlaceRail
        items={sura.segments.flatMap((segment) =>
          segment.level === "basmala"
            ? []
            : [
                {
                  id: `${sura.number}-${segment.number}`,
                  label: String(segment.number),
                  mark: (debates[segment.address] ?? []).length > 0,
                },
              ],
        )}
      />

      <ol className="mt-2 mb-6">
        {sura.segments.map((segment) =>
          segment.level === "basmala" ? (
            <li key={segment.address} className="pt-5 pb-2">
              <p className="quran text-center text-[1.6rem] leading-loose" lang="ar" translate="no" dir="rtl">
                {segment.text}
              </p>
              <Translations segment={segment} chosen={chosen} className="text-center text-sm text-muted-foreground" />
            </li>
          ) : (
            <li
              key={segment.address}
              id={`${sura.number}-${segment.number}`}
              className="long-row flex scroll-mt-14 flex-col gap-1 border-b py-4 target:bg-highlight sm:flex-row sm:items-start sm:gap-5"
            >
              <span className="flex min-w-16 shrink-0 items-center gap-3 text-xs sm:flex-col sm:gap-1">
                <a
                  href={`#${sura.number}-${segment.number}`}
                  className="group/star flex items-center gap-3 tabular-nums text-muted-foreground no-underline sm:flex-col sm:gap-0.5"
                >
                  <span aria-hidden>
                    <StarNumber>{segment.number}</StarNumber>
                  </span>
                  {sura.number}:{segment.number}
                </a>
                <Link href={bookPath(TAFSIR, [sura.number, segment.number])} title={t.tafsirHint}>
                  {t.tafsir}
                </Link>
              </span>
              <div className="flex flex-1 flex-col gap-2">
                <p className="quran text-[1.55rem] leading-[2.3] sm:text-[1.75rem]" lang="ar" translate="no" dir="rtl">
                  {segment.text}
                </p>
                <Translations segment={segment} chosen={chosen} className="leading-relaxed" />
                <VideoList videos={videos[segment.address] ?? []} compact />
                <DebateMentions debates={debates[segment.address] ?? []} />
              </div>
            </li>
          ),
        )}
      </ol>
      <ScrollToHash />

      <nav className="flex justify-between gap-4 pb-6">
        {number > 1 ? (
          <Link href={`/quran/${number - 1}`} className="tap inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {t.previous}
          </Link>
        ) : (
          <span />
        )}
        {number < 114 && (
          <Link href={`/quran/${number + 1}`} className="tap inline-flex items-center gap-1">
            {t.next}
            <ArrowRight className="size-4" />
          </Link>
        )}
      </nav>

      {sura.attribution && (
        <footer className="border-t pt-4 text-sm text-muted-foreground">
          {t.attribution}: {sura.attribution.title} {sura.attribution.version},{" "}
          <a href={sura.attribution.url} target="_blank" rel="noreferrer">
            Tanzil Project (tanzil.net)
          </a>
          , {sura.attribution.license}, {t.unchanged}.
          {chosen.map((tr) => (
            <Fragment key={tr.id}>
              <br />
              {t.translation.label}: {tr.versionTitle} —{" "}
              <a href={tr.url} target="_blank" rel="noreferrer">
                {tr.title}
              </a>
              , {tr.license}
              {tr.verification === "unverified" && <>, {t.translation.unverified}</>}.
            </Fragment>
          ))}
          {chosen.length > 0 && (
            <>
              <br />
              {t.translation.about}
            </>
          )}
        </footer>
      )}
    </>
  );
}
