import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClaimAnswer, ClaimQuestion, VERDICTS } from "@/modules/claims";
import { getClaim } from "@/modules/claims/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { RememberGuess } from "@/shared/guess/guess-deck";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";

const t = getMessages().claims;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function ClaimPage({ params, searchParams }: PageProps<"/claims/[slug]">) {
  return (
    <Page>
      <nav className="mt-6 mb-4 text-sm">
        <Link href="/claims" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.all}
        </Link>
      </nav>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <OneClaim params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

// Without a guess, the claim and the four buttons; with one (?guess=…), the
// answer and the texts.
async function OneClaim({ params, searchParams }: Pick<PageProps<"/claims/[slug]">, "params" | "searchParams">) {
  await connection();
  const { slug } = await params;
  const { guess } = await searchParams;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) notFound();
  const claim = await getClaim(slug, activeLocale(), (await getSession())?.role === "admin");
  if (!claim) notFound();
  if (!guess) {
    return <ClaimQuestion claim={claim} heading="h1" label={t.number.replace("{n}", String(claim.place)).replace("{total}", String(claim.total))} />;
  }
  const chosen = VERDICTS.find((v) => v === guess) ?? null;
  return (
    <>
      {chosen && <RememberGuess game="claims" slug={claim.slug} right={chosen === claim.verdict} />}
      <ClaimAnswer claim={claim} guess={chosen} />
    </>
  );
}
