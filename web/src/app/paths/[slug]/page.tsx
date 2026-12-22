import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PathEnd, PathWalk, RememberSteps } from "@/modules/paths";
import { getPath } from "@/modules/paths/server";
import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";

const t = getMessages().paths;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

export default function PathPage({ params, searchParams }: PageProps<"/paths/[slug]">) {
  return (
    <Page>
      <nav className="mt-6 mb-4 text-sm">
        <Link href="/paths" className="inline-flex items-center gap-1">
          <ArrowLeft className="size-4" />
          {t.all}
        </Link>
      </nav>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <OnePath params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

// ?step=3 — a step of the path, ?step=done — its end; no step — the first one.
async function OnePath({ params, searchParams }: Pick<PageProps<"/paths/[slug]">, "params" | "searchParams">) {
  await connection();
  const { slug } = await params;
  const { step: raw } = await searchParams;
  const number = raw === undefined ? 1 : raw === "done" ? null : Number(raw);
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || (number !== null && !(Number.isInteger(number) && number > 0)) || !isDatabaseConfigured()) notFound();
  const found = await getPath(slug, number, activeLocale(), (await getSession())?.role === "admin");
  if (!found) notFound();
  const { path, step } = found;
  if (!step || number === null) {
    return (
      <>
        <RememberSteps slug={path.slug} passed={path.steps} />
        <PathEnd path={path} />
      </>
    );
  }
  return (
    <>
      {number > 1 && <RememberSteps slug={path.slug} passed={number - 1} />}
      <PathWalk path={path} step={step} number={number} />
    </>
  );
}
