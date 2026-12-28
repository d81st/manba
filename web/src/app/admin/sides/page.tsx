import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Page } from "@/shared/layout/page";
import { getMessages } from "@/shared/i18n";
import { requireAdmin } from "@/shared/auth/auth";
import { revisionsOf } from "@/shared/forms/revision.server";
import { SideForm } from "@/modules/topics";
import { listSides } from "@/modules/topics/server";

const t = getMessages().admin;

export function generateMetadata(): Metadata {
  return { title: t.sides.title };
}

export default function SidesPage() {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin">← {t.title}</Link>
      </nav>
      <h1 className="mt-3 text-2xl font-semibold">{t.sides.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.sides.intro}</p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Sides />
      </Suspense>
    </Page>
  );
}

async function Sides() {
  await connection();
  await requireAdmin();
  const revisions = await revisionsOf("position_side"); // before the records, as in the other editors
  const sides = await listSides();
  const nextPosition = Math.max(0, ...sides.map((s) => s.position)) + 1;
  return (
    <div className="mt-6 space-y-3">
      {sides.map((side) => (
        <SideForm key={`${side.id}-${side.title}-${side.slug}-${side.position}`} side={side} revision={revisions[side.id] ?? "0"} nextPosition={nextPosition} t={t.sides} />
      ))}
      <SideForm key={`new-${sides.length}`} side={null} nextPosition={nextPosition} t={t.sides} />
    </div>
  );
}
