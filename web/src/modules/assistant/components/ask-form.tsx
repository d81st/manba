import { Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import { MAX_QUESTION } from "../assistant.analysis";

const t = getMessages().assistant;
const a = getMessages().assistantAnswers;

// The question box; the view (list or graph) is kept when asking again.
export function AskForm({ q, view }: { q: string; view: "list" | "graph" }) {
  return (
    <form action="/assistant" className="mt-4 flex gap-2">
      <Input name="q" defaultValue={q} placeholder={a.askPlaceholder} maxLength={MAX_QUESTION} aria-label={t.title} className="h-12 flex-1 text-base" />
      {view === "graph" && <input type="hidden" name="view" value="graph" />}
      <Button type="submit" className="h-12">
        <Search />
        {t.submit}
      </Button>
    </form>
  );
}

// Under an answer: a short question here goes on with it ("а для женщин?").
export function FollowUpForm({ after, className }: { after: string; className?: string }) {
  return (
    <form action="/assistant" className={cn("space-y-1.5", className)}>
      <label htmlFor="follow-up" className="text-sm text-muted-foreground">
        {a.followUp}
      </label>
      <div className="flex gap-2">
        <Input id="follow-up" name="q" placeholder={a.followUpPlaceholder} maxLength={MAX_QUESTION} className="h-11 flex-1" required />
        <input type="hidden" name="after" value={after} />
        <Button type="submit" variant="outline" className="h-11">
          {t.submit}
        </Button>
      </div>
    </form>
  );
}

export function Examples() {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t.examples}:</span>
      {t.exampleQueries.map((e) => (
        <Link key={e} href={`/assistant?q=${encodeURIComponent(e)}`} className="rounded-full border px-3 py-0.5 no-underline hover:bg-accent">
          {e}
        </Link>
      ))}
    </p>
  );
}
