import Link from "next/link";
import { getMessages } from "@/shared/i18n";
import { cn } from "@/shared/ui/utils";
import type { ListFilter } from "../../topic.constants";
import type { TopicSummary } from "../../topic.types";
import { TopicCards } from "../topic-cards";

const t = getMessages().topics;

const FILTERS: { key: ListFilter | null; label: string }[] = [
  { key: null, label: t.allCategories },
  { key: "hard", label: t.hardOnly },
  { key: "quran_text", label: t.quranTextOnly },
  { key: "sira", label: t.siraOnly },
  { key: "cities", label: t.citiesOnly },
  { key: "testimony", label: t.testimonyOnly },
  { key: "science", label: t.scienceOnly },
];

// The public list of topics with the category filters above it.
export function TopicList({ topics, active }: { topics: TopicSummary[]; active: ListFilter | null }) {
  return (
    <>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        {FILTERS.map((filter) => {
          const href = filter.key ? `/topics?category=${filter.key}` : "/topics";
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "rounded-full border px-3 py-1 no-underline",
                filter.key === active ? "border-primary bg-primary text-primary-foreground" : "text-foreground hover:bg-accent",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>
      {topics.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          {active ? t.emptyCategory : t.empty}{" "}
          {active && (
            <Link href="/topics" className="text-foreground">
              {t.allCategories}
            </Link>
          )}
        </p>
      ) : (
        <TopicCards topics={topics} look="questions" />
      )}
    </>
  );
}
