import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SourceCard, TranslationMark } from "@/modules/translations";
import { getTranslationSources } from "@/modules/translations/server";
import { isDatabaseConfigured } from "@/shared/db";
import { getMessages, plural } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";
import { ScrollToHash } from "@/shared/layout/scroll-to-hash";
import { SectionHead } from "@/shared/layout/section-head";

const messages = getMessages();
const t = messages.translations;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// Where every translation of the site comes from.
export default function TranslationsPage() {
  return (
    <Page>
      <SectionHead section="translations" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="text-muted-foreground">{messages.hadith.loading}</p>}>
        <Sources />
      </Suspense>
    </Page>
  );
}

async function Sources() {
  await connection();
  if (!isDatabaseConfigured()) return <p>{t.empty}</p>;
  const { published, working } = await getTranslationSources();
  return (
    <div className="space-y-10 pb-8">
      <section id="published" className="scroll-mt-20">
        <h2 className="font-display text-2xl font-semibold">{t.published}</h2>
        <p className="mt-1 max-w-prose text-muted-foreground">{t.publishedAbout}</p>
        <ul className="mt-3 border-t">
          {published.map((source) => (
            <SourceCard key={source.url + source.name} source={source} />
          ))}
        </ul>
      </section>
      <section id="working" className="scroll-mt-20">
        <h2 className="font-display text-2xl font-semibold">{t.working}</h2>
        <p className="mt-1 max-w-prose text-muted-foreground">{t.workingAbout}</p>
        <div className="mt-3 space-y-2 border-y py-4">
          <TranslationMark />
          {(["ru", "en"] as const).map((language) => (
            <p key={language}>
              <span className="text-muted-foreground">{t.languages[language]}: </span>
              {[...working[language].works.map((w) => `${w.title} — ${plural(w.texts, t.texts)}`), `${t.quotes} — ${working[language].quotes}`].join("; ")}
            </p>
          ))}
        </div>
      </section>
      <ScrollToHash />
    </div>
  );
}
