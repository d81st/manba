import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SectionHead } from "@/shared/layout/section-head";
import { TopicCards } from "@/modules/topics";
import { Page } from "@/shared/layout/page";
import { Badge } from "@/shared/ui/badge";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { EXTERNAL_IDS } from "@/shared/addresses/external";
import { listPublishedTopics, listTopicsForAdmin } from "@/modules/topics/server";
import { isPreview } from "@/shared/auth/preview";
import { listParallels } from "@/modules/origins/server";
import { TRADITIONS } from "@/modules/origins";
import { PreviewBar } from "@/shared/layout/preview";

const messages = getMessages();
const t = messages.origins;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// «Истоки и связи с другими учениями» (docs/PLAN.md): links between passages
// of Islam's sources and texts of other religions, grouped by teaching.
export default function OriginsPage({ searchParams }: PageProps<"/origins">) {
  return (
    <Page>
      <SectionHead section="origins" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="mt-6 text-muted-foreground">{messages.hadith.loading}</p>}>
        <Links searchParams={searchParams} />
        <Testimonies searchParams={searchParams} />
      </Suspense>
      <section className="mt-10 mb-8">
        <h2 className="font-display text-xl font-semibold">{t.library}</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t.libraryHint}</p>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {EXTERNAL_IDS.map((work) => (
            <li key={work}>
              <Link href={`/external/${work}`}>{messages.external.works[work]}</Link>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

async function Links({ searchParams }: Pick<PageProps<"/origins">, "searchParams">) {
  await connection();
  const preview = await isPreview(await searchParams);
  if (!isDatabaseConfigured()) return <p className="mt-6 text-destructive">{messages.quran.noDatabase}</p>;
  const parallels = await listParallels(preview);
  const suffix = preview ? "?drafts=1" : "";
  return (
    <>
      <PreviewBar href="/origins" preview={preview} />
      {parallels.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          {t.empty} <Link href="/admin/origins">{t.drafts}</Link>
        </p>
      ) : (
        TRADITIONS.filter((tr) => parallels.some((p) => p.tradition === tr)).map((tradition) => (
          <section key={tradition} className="mt-6">
            <h2 className="mb-3 font-display text-xl font-semibold">{t.traditions[tradition]}</h2>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {parallels
                .filter((p) => p.tradition === tradition)
                .map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/origins/${p.slug}${suffix}`}
                      className="group/star flex h-full flex-col gap-3 border-t py-4 text-foreground no-underline transition-colors hover:border-(--tint)"
                    >
                      <span className="font-display text-lg leading-snug font-semibold">{p.title}</span>
                      <Thread from={p.islam} to={p.external} />
                      <span className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">{t.kinds[p.kind as keyof typeof t.kinds]}</Badge>
                        <Badge variant="outline">{t.degrees[p.degree as keyof typeof t.degrees]}</Badge>
                        {p.status !== "published" && <Badge variant="outline">{t.draft}</Badge>}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}

// The two texts of a link and the thread between them.
function Thread({ from, to }: { from: string; to: string }) {
  return (
    <span className="flex items-center gap-1 text-sm tabular-nums">
      <span className="max-w-[40%] rounded-lg bg-primary px-3 py-1.5 text-primary-foreground">{from}</span>
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden className="h-6 min-w-10 flex-1 fill-none stroke-(--tint)">
        <path d="M0 12C25 -8 45 30 60 12S90 4 100 12" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--tint)" />
      <span className="max-w-[45%] rounded-lg border-2 border-(--tint) px-3 py-1 text-(--tint)">{to}</span>
    </span>
  );
}

// Early non-Muslim testimonies: topics of the category testimony (migration 018).
async function Testimonies({ searchParams }: Pick<PageProps<"/origins">, "searchParams">) {
  await connection();
  const preview = await isPreview(await searchParams);
  if (!isDatabaseConfigured()) return null;
  const topics = (preview ? await listTopicsForAdmin(undefined, "testimony") : await listPublishedTopics())
    .filter((topic) => topic.category === "testimony" && topic.status !== "retired")
    .sort((a, b) => a.id - b.id);
  return (
    <section id="testimonies" className="mt-10 scroll-mt-4">
      <h2 className="font-display text-xl font-semibold">{t.testimonies}</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{t.testimoniesHint}</p>
      {topics.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{t.testimoniesEmpty}</p>
      ) : (
        <TopicCards topics={topics} look="quotes" preview={preview} />
      )}
    </section>
  );
}
