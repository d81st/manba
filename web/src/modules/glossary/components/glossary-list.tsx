"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import type { Messages } from "@/shared/i18n";
import { searchKey } from "@/shared/text/arabic";
import { cn } from "@/shared/ui/utils";
import type { TermSummary } from "../term.types";

// Latin letters without diacritics, Cyrillic lowercased, Arabic folded.
function normalize(text: string) {
  return searchKey(text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()).replace(/[ʿʾ'’`-]/g, "");
}

export function GlossaryList({ terms, t }: { terms: TermSummary[]; t: Messages["glossary"] }) {
  const [query, setQuery] = useState("");
  const [basicOnly, setBasicOnly] = useState(false);

  const shown = useMemo(() => {
    const q = normalize(query.trim());
    const list = terms.filter(
      (term) =>
        (!basicOnly || term.isBasic) &&
        (!q || [term.translation, term.transliteration, term.arabic].some((field) => normalize(field).includes(q))),
    );
    return basicOnly ? [...list].sort((a, b) => (a.basicOrder ?? 0) - (b.basicOrder ?? 0)) : list;
  }, [terms, query, basicOnly]);

  if (terms.length === 0) return <p className="mt-6 text-muted-foreground">{t.empty}</p>;

  return (
    <>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="h-10 ps-9"
          />
        </div>
        <div className="flex gap-2 text-sm" role="group">
          {[false, true].map((basic) => (
            <button
              key={String(basic)}
              type="button"
              aria-pressed={basicOnly === basic}
              onClick={() => setBasicOnly(basic)}
              className={cn(
                "min-h-9 rounded-full border px-4 py-1",
                basicOnly === basic ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              {basic ? t.basicOnly : t.all}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t.nothing}</p>
      ) : (
        <>
          {basicOnly && shown.length > 1 && <TermPath terms={shown} t={t} />}
          <ul className="mt-6 grid gap-x-8 border-t sm:grid-cols-2">
            {shown.map((term) => (
              <li key={term.id}>
                <Link
                  href={`/glossary/${term.slug}`}
                  className="group/star flex h-full gap-4 border-b py-4 text-foreground no-underline"
                >
                  <span className="ar grid min-h-20 w-28 shrink-0 place-items-center rounded-lg bg-(--tint)/10 px-2 text-center text-2xl leading-normal text-(--tint) transition-colors group-hover/star:bg-(--tint) group-hover/star:text-(--tint-ink)" lang="ar" translate="no">
                    {term.arabic}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-display text-lg leading-snug font-semibold">
                      {basicOnly && term.basicOrder && (
                        <span className="me-2 text-muted-foreground tabular-nums">{term.basicOrder}.</span>
                      )}
                      {term.translation}
                    </span>
                  <span className="text-sm text-(--tint) italic">
                    {term.transliteration}
                    {term.isBasic && !basicOnly && (
                      <Badge variant="secondary" className="ms-2 not-italic">
                        {t.basicOnly}
                      </Badge>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">{term.short}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

// The first-50 set as a path. The number is the place in the set. The short
// text of each term stays in the list under the path.
function TermPath({ terms, t }: { terms: TermSummary[]; t: Messages["glossary"] }) {
  return (
    <nav aria-label={t.path} className="mt-5 rounded-2xl bg-(--tint)/8 p-4">
      <p className="text-sm text-muted-foreground">{t.pathHint}</p>
      <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {terms.map((term) => (
          <li key={term.id}>
            <Link
              href={`/glossary/${term.slug}`}
              className="flex h-full flex-col items-center rounded-lg bg-card px-2 py-2 text-center text-foreground no-underline transition-transform hover:-translate-y-0.5"
            >
              <span className="text-xs tabular-nums text-muted-foreground">{term.basicOrder}</span>
              <span className="ar text-2xl leading-loose text-(--tint)" lang="ar" translate="no" dir="rtl">
                {term.arabic}
              </span>
              <span className="text-sm">{term.translation}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
