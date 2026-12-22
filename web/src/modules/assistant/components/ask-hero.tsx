import { Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { getMessages } from "@/shared/i18n";
import { MAX_QUESTION } from "../assistant.analysis";

const t = getMessages().assistantAnswers;

// The first thing on the home page: one large question box. "children" are
// the questions to press instead of typing.
export function AskHero({ children }: { children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border bg-card p-5 text-card-foreground shadow-sm sm:p-8">
      <h1 className="text-2xl font-semibold text-balance sm:text-3xl">{t.ask}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{t.askHint}</p>
      <form action="/assistant" className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Input name="q" placeholder={t.askPlaceholder} maxLength={MAX_QUESTION} aria-label={t.ask} className="h-14 sm:flex-1 rounded-xl bg-background text-base sm:text-lg" />
        <Button type="submit" className="h-12 rounded-xl px-6 text-base sm:h-14">
          <Search />
          {t.askButton}
        </Button>
      </form>
      <div className="mt-5">{children}</div>
    </section>
  );
}
