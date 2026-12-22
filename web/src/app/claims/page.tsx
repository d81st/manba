import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClaimsDeck } from "@/modules/claims";
import { listClaims } from "@/modules/claims/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";
import { SectionHead } from "@/shared/layout/section-head";

const messages = getMessages();
const t = messages.claims;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// «Правда ли, что…» (docs/PLAN.md, migration 121).
export default function ClaimsPage() {
  return (
    <Page>
      <SectionHead section="claims" title={t.title} lead={t.intro} />
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Claims />
      </Suspense>
    </Page>
  );
}

async function Claims() {
  await connection();
  if (!isDatabaseConfigured()) return <p className="text-destructive">{messages.quran.noDatabase}</p>;
  const claims = await listClaims(activeLocale(), (await getSession())?.role === "admin");
  if (claims.length === 0) return <p className="text-muted-foreground">{t.empty}</p>;
  // The verdicts stay on the server: the page does not give them away.
  return <ClaimsDeck claims={claims.map(({ slug, claim }) => ({ slug, claim }))} />;
}
