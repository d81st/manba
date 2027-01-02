import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { StatusBadge } from "@/app/admin/status-badge";
import { ANSWER_SECTIONS, ANSWER_STATUSES } from "@/modules/assistant";
import { claimPath, type ClaimRecord, VERDICTS } from "@/modules/claims";
import { claimRefsText, listClaimRecords, publishClaimsAction, saveClaimAction } from "@/modules/claims/server";
import { requireAdmin } from "@/shared/auth/auth";
import { FormDraft } from "@/shared/forms/editing";
import { revisionsOf } from "@/shared/forms/revision.server";
import { getMessages } from "@/shared/i18n";
import { Page } from "@/shared/layout/page";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Lead } from "@/shared/ui/lead";
import { Textarea } from "@/shared/ui/textarea";

const messages = getMessages();
const t = messages.admin.claims;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// The claims of «Правда ли, что…» (migration 121): look at each as the reader
// will, correct it, publish it.
export default function ClaimsPage({ searchParams }: PageProps<"/admin/claims">) {
  return (
    <Page>
      <h1 className="mt-8 text-2xl font-semibold">{t.title}</h1>
      <Lead className="mt-1">{t.intro}</Lead>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Claims searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Claims({ searchParams }: Pick<PageProps<"/admin/claims">, "searchParams">) {
  await connection();
  await requireAdmin();
  const params = await searchParams;
  const revisions = await revisionsOf("claim"); // before the records, as in the other editors
  const claims = await listClaimRecords();
  const waiting = claims.filter((a) => a.status === "review").length;
  const saved = params.saved === "1" && !params.error;
  const error = params.error === "conflict" ? messages.forms.editing.conflictPage : typeof params.error === "string" ? ((t.errors as Record<string, string>)[params.error] ?? t.errors.invalid) : null;
  return (
    <>
      {error && (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {params.saved === "1" && !error && (
        <Alert className="mt-4">
          <AlertDescription>{t.saved}</AlertDescription>
        </Alert>
      )}
      {waiting > 0 && (
        <form action={publishClaimsAction} className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
          <input type="hidden" name="all" value="1" />
          <span>{t.waiting.replace("{n}", String(waiting))}</span>
          <Button type="submit">{t.publishAll}</Button>
        </form>
      )}
      <ul className="mt-6 divide-y rounded-xl border bg-card">
        {claims.map((a) => (
          <li key={a.id} id={a.slug} className="scroll-mt-20 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{a.claim}</span>
              <span className="text-sm text-muted-foreground">{messages.claims.guesses[a.verdict]}</span>
              <StatusBadge status={a.status} />
              {/* Opened from here the claim looks as the reader will see it. */}
              <Link href={claimPath(a.slug, "show")} className="tap text-sm">
                {t.look}
              </Link>
              {a.status === "review" && (
                <form action={publishClaimsAction} className="ms-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <Button type="submit" variant="outline" size="sm">
                    {t.publish}
                  </Button>
                </form>
              )}
            </div>
            <details className="mt-2">
              <summary className="tap cursor-pointer text-sm text-muted-foreground">{t.edit}</summary>
              <ClaimForm claim={a} revision={revisions[a.id] ?? "0"} saved={saved} refused={Boolean(error)} />
            </details>
          </li>
        ))}
      </ul>
      <section className="mt-6 rounded-xl border bg-card p-4">
        <h2 className="text-lg font-semibold">{t.add}</h2>
        <ClaimForm key={claims.length} saved={saved} refused={Boolean(error)} />
      </section>
    </>
  );
}

function ClaimForm({ claim, revision, saved, refused }: { claim?: ClaimRecord; revision?: string; saved: boolean; refused: boolean }) {
  const id = (name: string) => `${name}-${claim?.id ?? "new"}`;
  const text = (name: keyof typeof t.fields, value: string, rows?: number) => (
    <div className="space-y-1">
      <Label htmlFor={id(name)}>{t.fields[name]}</Label>
      {rows ? (
        <Textarea id={id(name)} name={name} rows={rows} defaultValue={value} />
      ) : (
        <Input id={id(name)} name={name} defaultValue={value} />
      )}
      {t.hints[name as keyof typeof t.hints] && <p className="text-xs text-muted-foreground">{t.hints[name as keyof typeof t.hints]}</p>}
    </div>
  );
  return (
    <form action={saveClaimAction} className="mt-3 space-y-3">
      {claim && <input type="hidden" name="id" value={claim.id} />}
      <FormDraft name={`claim:${claim?.id ?? "new"}`} revision={revision} saved={saved} refused={refused} />
      {text("claim", claim?.claim ?? "")}
      {text("claimEn", claim?.claimEn ?? "")}
      {text("slug", claim?.slug ?? "")}
      <div className="space-y-1">
        <Label htmlFor={id("verdict")}>{t.verdict}</Label>
        <select id={id("verdict")} name="verdict" defaultValue={claim?.verdict ?? "quran"} className="block h-9 rounded-md border bg-background px-2 text-sm">
          {VERDICTS.map((v) => (
            <option key={v} value={v}>
              {messages.claims.guesses[v]}
            </option>
          ))}
        </select>
      </div>
      {text("note", claim?.note ?? "", 3)}
      {text("noteEn", claim?.noteEn ?? "", 3)}
      {text("searched", claim?.searched ?? "")}
      {ANSWER_SECTIONS.map((section) => (
        <div key={section}>{text(section, claim ? claimRefsText(claim, section) : "", 2)}</div>
      ))}
      {text("topic", claim?.topic ?? "")}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="hard" defaultChecked={claim?.hard} />
        {t.hard}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <select name="status" defaultValue={claim?.status ?? "draft"} aria-label={t.status} className="h-9 rounded-md border bg-background px-2 text-sm">
          {ANSWER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {messages.admin.statuses[s]}
            </option>
          ))}
        </select>
        <Button type="submit">{t.save}</Button>
      </div>
    </form>
  );
}
