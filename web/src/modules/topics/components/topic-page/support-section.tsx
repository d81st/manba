import { getMessages } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import type { TopicSupport } from "../../topic.types";

const t = getMessages().topics.support;

// «Опора»: facts on what the topic stands on — the books it cites by canon,
// which sides have a position, the Arabic quotations found in the books, who
// checked it. Facts about the selection, not a verdict on any side.
export function SupportSection({ support }: { support: TopicSupport }) {
  const canons = (["common", "sunni", "shia", "external"] as const).filter(
    (key) => support.byCanon[key] > 0,
  );
  return (
    <section
      aria-labelledby="support-title"
      className="rounded-xl border bg-card p-4 text-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="support-title" className="font-semibold">
          {t.title}
        </h2>
        <Badge
          variant={support.checkedBy === "specialist" ? "default" : "secondary"}
        >
          {t.checked[support.checkedBy as keyof typeof t.checked] ??
            support.checkedBy}
        </Badge>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">{t.books}</dt>
        <dd>
          <span className="font-medium tabular-nums">{support.books}</span>
          {canons.length > 0 &&
            ": " +
              canons
                .map((key) => `${t.canons[key]} — ${support.byCanon[key]}`)
                .join(", ")}
        </dd>
        <dt className="text-muted-foreground">{t.sides}</dt>
        <dd>
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {support.sides.map((side) => (
              <li
                key={side.title}
                className={side.present ? "" : "text-muted-foreground"}
              >
                <span aria-hidden="true">{side.present ? "✓" : "—"}</span>{" "}
                {side.title}
                {!side.present && (
                  <span className="sr-only"> ({t.noPosition})</span>
                )}
              </li>
            ))}
          </ul>
        </dd>
        {support.quotesTotal > 0 && (
          <>
            <dt className="text-muted-foreground">{t.quotes}</dt>
            <dd className="tabular-nums">
              {support.quotesFound} {t.of} {support.quotesTotal}
            </dd>
          </>
        )}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{t.hint}</p>
    </section>
  );
}
