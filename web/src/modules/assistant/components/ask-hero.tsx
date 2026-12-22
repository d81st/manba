import { Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Motif } from "@/shared/ui/motif";
import { getMessages } from "@/shared/i18n";
import { MAX_QUESTION } from "../assistant.analysis";

const t = getMessages().assistantAnswers;

// The first thing on the home page: one large question box. "children" are
// the questions to press instead of typing.
export function AskHero({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative isolate mt-6 overflow-hidden rounded-3xl bg-(--binding-1) p-5 text-(--binding-ink) sm:p-10">
      <Motif name="spring" className="ask-hero-rings absolute inset-0 -z-10 size-full" />
      <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">{t.ask}</h1>
      <p className="mt-3 max-w-xl opacity-90">{t.askHint}</p>
      <form action="/assistant" className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Input name="q" placeholder={t.askPlaceholder} maxLength={MAX_QUESTION} aria-label={t.ask} className="h-14 rounded-xl border-0 bg-card text-base text-foreground shadow-lg sm:flex-1 sm:text-lg" />
        <Button type="submit" className="h-12 rounded-xl bg-(--binding-ink) px-6 text-base text-(--binding-1) hover:bg-(--binding-ink)/90 sm:h-14">
          <Search />
          {t.askButton}
        </Button>
      </form>
      <div className="ask-hero-questions mt-6">{children}</div>
    </section>
  );
}
