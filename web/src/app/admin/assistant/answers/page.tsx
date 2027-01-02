import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { StatusBadge } from "@/app/admin/status-badge";
import { ANSWER_SECTIONS, ANSWER_STATUSES, type AnswerRecord, askPath } from "@/modules/assistant";
import { listAnswers, publishAnswersAction, refsText, saveAnswerAction } from "@/modules/assistant/server";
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
const t = messages.admin.assistantAnswers;

export function generateMetadata(): Metadata {
  return { title: t.title };
}

// The prepared answers of the assistant (migration 118): look at each as the
// reader will, correct it, publish it.
export default function AnswersPage({ searchParams }: PageProps<"/admin/assistant/answers">) {
  return (
    <Page>
      <nav className="mt-6 text-sm">
        <Link href="/admin/assistant">← {messages.admin.assistant.title}</Link>
      </nav>
      <h1 className="mt-3 text-2xl font-semibold">{t.title}</h1>
      <Lead className="mt-1">{t.intro}</Lead>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">…</p>}>
        <Answers searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Answers({ searchParams }: Pick<PageProps<"/admin/assistant/answers">, "searchParams">) {
  await connection();
  await requireAdmin();
  const params = await searchParams;
  const revisions = await revisionsOf("assistant_answer"); // before the records, as in the other editors
  const answers = await listAnswers();
  const waiting = answers.filter((a) => a.status === "review").length;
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
        <form action={publishAnswersAction} className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
          <input type="hidden" name="all" value="1" />
          <span>{t.waiting.replace("{n}", String(waiting))}</span>
          <Button type="submit">{t.publishAll}</Button>
        </form>
      )}
      <ul className="mt-6 divide-y rounded-xl border bg-card">
        {answers.map((a) => (
          <li key={a.id} id={a.slug} className="scroll-mt-20 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{a.question}</span>
              <StatusBadge status={a.status} />
              {/* Opened from here the answer looks as the reader will see it. */}
              <Link href={askPath(a.question)} className="tap text-sm">
                {t.look}
              </Link>
              {a.status === "review" && (
                <form action={publishAnswersAction} className="ms-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <Button type="submit" variant="outline" size="sm">
                    {t.publish}
                  </Button>
                </form>
              )}
            </div>
            <details className="mt-2">
              <summary className="tap cursor-pointer text-sm text-muted-foreground">{t.edit}</summary>
              <AnswerForm answer={a} revision={revisions[a.id] ?? "0"} saved={saved} refused={Boolean(error)} />
            </details>
          </li>
        ))}
      </ul>
      <section className="mt-6 rounded-xl border bg-card p-4">
        <h2 className="text-lg font-semibold">{t.add}</h2>
        <AnswerForm key={answers.length} saved={saved} refused={Boolean(error)} />
      </section>
    </>
  );
}

function AnswerForm({ answer, revision, saved, refused }: { answer?: AnswerRecord; revision?: string; saved: boolean; refused: boolean }) {
  const id = (name: string) => `${name}-${answer?.id ?? "new"}`;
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
    <form action={saveAnswerAction} className="mt-3 space-y-3">
      {answer && <input type="hidden" name="id" value={answer.id} />}
      <FormDraft name={`assistant_answer:${answer?.id ?? "new"}`} revision={revision} saved={saved} refused={refused} />
      {text("question", answer?.question ?? "")}
      {text("questionEn", answer?.questionEn ?? "")}
      {text("slug", answer?.slug ?? "")}
      {text("phrasings", answer?.phrasings.join("\n") ?? "", 6)}
      {ANSWER_SECTIONS.map((section) => (
        <div key={section}>{text(section, answer ? refsText(answer, section) : "", 2)}</div>
      ))}
      {text("related", answer?.related.join(", ") ?? "")}
      {text("topic", answer?.topic ?? "")}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="hard" defaultChecked={answer?.hard} />
        {t.hard}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <select name="status" defaultValue={answer?.status ?? "draft"} aria-label={t.status} className="h-9 rounded-md border bg-background px-2 text-sm">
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
