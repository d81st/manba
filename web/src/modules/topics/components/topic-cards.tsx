import { ArrowRight, Scale } from "lucide-react";
import Link from "next/link";
import { getMessages } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { StarNumber } from "@/shared/ui/motif";
import { cn } from "@/shared/ui/utils";
import type { TopicSummary } from "../topic.types";
import { TopicBadge } from "./topic-badges";

// How a list of topics looks:
//   questions — a contents page: the first question large, the rest in two columns;
//   steps     — a numbered way, each topic after the one before;
//   ledger    — one line for a topic, its question beside the title;
//   quotes    — words of others: the question in italics after a quotation mark.
type Look = "questions" | "steps" | "ledger" | "quotes";

type Card = Pick<TopicSummary, "id" | "slug" | "title" | "question" | "category"> & { status?: string };

const messages = getMessages();

const LISTS: Record<Look, string> = {
  questions: "mt-6 grid gap-x-8 sm:grid-cols-2",
  steps: "mt-4 grid gap-x-8 sm:grid-cols-2",
  ledger: "mt-4 border-t",
  quotes: "mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2",
};

export function TopicCards({ topics, look, preview = false }: { topics: Card[]; look: Look; preview?: boolean }) {
  const List = look === "steps" ? "ol" : "ul";
  return (
    <List className={LISTS[look]}>
      {topics.map((topic, i) => {
        const href = preview ? `/topics/${topic.slug}?drafts=1` : `/topics/${topic.slug}`;
        const status = topic.status && topic.status !== "published" && (
          <Badge variant="outline">{messages.admin.statuses[topic.status as keyof typeof messages.admin.statuses] ?? topic.status}</Badge>
        );
        const lead = look === "questions" && i === 0;
        return (
          <li key={topic.id} className={cn(lead && "sm:col-span-2")}>
            <Link href={href} className="group/star block h-full text-foreground no-underline">
              {look === "questions" && (
                <span className={cn("flex h-full flex-col gap-1.5 border-t py-5 transition-colors group-hover/star:border-(--tint)", lead && "border-t-4 border-(--tint) sm:py-7")}>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground empty:hidden">
                    {topic.category.startsWith("hard") && <Scale className="size-4 text-(--tint)" aria-hidden />}
                    <TopicBadge category={topic.category} />
                    {status}
                  </span>
                  <span className={cn("font-display leading-snug font-semibold text-balance", lead ? "text-2xl sm:text-3xl" : "text-xl")}>{topic.title}</span>
                  <span className={cn("text-muted-foreground", lead ? "max-w-2xl" : "text-sm")}>{topic.question}</span>
                  <ArrowRight className="mt-auto size-5 text-(--tint) transition-transform group-hover/star:translate-x-1.5" aria-hidden />
                </span>
              )}
              {look === "steps" && (
                <span className="flex h-full gap-4 border-b py-4">
                  <StarNumber>{i + 1}</StarNumber>
                  <span className="flex flex-col gap-1">
                    <span className="font-display text-lg leading-snug font-semibold group-hover/star:text-(--tint)">{topic.title}</span>
                    <span className="text-sm text-muted-foreground">{topic.question}</span>
                    {status}
                  </span>
                </span>
              )}
              {look === "ledger" && (
                <span className="grid gap-x-6 gap-y-1 border-b px-2 py-3.5 transition-colors group-hover/star:bg-(--tint)/8 sm:grid-cols-[2fr_3fr_auto] sm:items-baseline">
                  <span className="font-display text-lg leading-snug font-semibold">{topic.title}</span>
                  <span className="text-sm text-muted-foreground">{topic.question}</span>
                  <span className="flex items-center gap-2">
                    {status}
                    <ArrowRight className="hidden size-4 self-center text-(--tint) sm:block" aria-hidden />
                  </span>
                </span>
              )}
              {look === "quotes" && (
                <span className="relative flex h-full flex-col gap-1 ps-10">
                  <span aria-hidden className="absolute start-0 -top-1 font-display text-5xl leading-none text-(--tint)/60">
                    «
                  </span>
                  <span className="font-display text-lg leading-snug font-semibold group-hover/star:text-(--tint)">{topic.title}</span>
                  <span className="text-sm text-muted-foreground italic">{topic.question}</span>
                  {status && <span>{status}</span>}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </List>
  );
}
