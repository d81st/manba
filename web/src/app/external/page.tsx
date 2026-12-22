import type { Metadata } from "next";
import Link from "next/link";
import { SectionHead } from "@/shared/layout/section-head";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { EXTERNAL_IDS } from "@/shared/addresses/external";

const messages = getMessages();
const t = messages.external;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function ExternalPage() {
  return (
    <Page>
      <SectionHead
        section="external"
        title={t.title}
        lead={t.intro}
        nav={
          <nav className="mt-5 text-sm">
            <Link href="/origins">← {messages.origins.title}</Link>
          </nav>
        }
      />
      <ul className="mt-6 mb-8 grid gap-3 sm:grid-cols-3">
        {EXTERNAL_IDS.map((work) => (
          <li key={work}>
            <Link
              href={`/external/${work}`}
              className="flex h-full flex-col gap-1 rounded-xl border bg-card px-4 py-3 text-card-foreground no-underline shadow-sm transition-colors hover:border-primary hover:bg-accent"
            >
              <span className="font-medium">{t.works[work]}</span>
              <span className="text-sm text-muted-foreground">{t.hints[work]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
