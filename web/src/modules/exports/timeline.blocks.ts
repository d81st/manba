import { groupByPeriod, historyDateLabel, type HistoryEvent } from "@/modules/history";
import { approxCommonEra, formatReading, pageOf, type SiraData, sortDates } from "@/modules/sira";
import { formatBookRef } from "@/shared/addresses/book-query";
import type { Messages } from "@/shared/i18n";
import { headingsAt, note, para } from "./common.blocks";
import type { Block } from "./export.types";

const joined = (parts: (string | false)[]) => parts.filter(Boolean).join(" · ");

// The events of the Prophet's life in their order, each with what every
// source says of its date, in its own words; then the relations of people.
export function siraBody(sira: SiraData, m: Messages, depth = 0): Block[] {
  const t = m.sira;
  const h = headingsAt(depth);
  const out: Block[] = [];

  if (sira.events.length) out.push(h(1, t.timelinePage.title), note(t.event.datesHint), note(`≈ — ${t.approx}.`));
  for (const event of sira.events) {
    const place = sira.places.find((p) => p.slug === event.place);
    out.push(h(2, event.title));
    if (place) out.push(note(`${t.event.place}: ${place.nameAr ? `${place.name} (${place.nameAr})` : place.name}`));
    for (const d of sortDates(event.dates)) {
      const era = approxCommonEra(d);
      out.push(
        { kind: "fragment", ref: joined([pageOf(d.address).label, d.holder, d.variant && t.variant]), text: d.quote },
        para(`${formatReading(d) || t.noDate}${era ? ` (${era})` : ""}`, { small: true }),
      );
      if (d.note) out.push(note(d.note));
    }
  }

  if (sira.relations.length) {
    const names = new Map(sira.people.map((p) => [p.slug, p.nameAr ? `${p.name} (${p.nameAr})` : p.name]));
    const kinds = t.relationKinds as Record<string, readonly string[]>;
    out.push(h(1, t.peoplePage.relations));
    for (const r of sira.relations) {
      const [a, b] = kinds[r.kind] ?? [r.kind, r.kind];
      out.push(
        para(`${names.get(r.a) ?? r.a} — ${a}; ${names.get(r.b) ?? r.b} — ${b}`),
        { kind: "fragment", ref: pageOf(r.address).label, text: r.quote },
      );
      if (r.note) out.push(note(r.note));
    }
  }
  return out;
}

// «Историческая линия» by centuries, as the page lists it: every date is the
// words of a source, and all of them are given where the sources differ.
export function historyBody(events: HistoryEvent[], m: Messages, depth = 0): Block[] {
  const t = m.history;
  const h = headingsAt(depth);
  const layers = t.layers as Record<string, string>;
  const { groups, undated } = groupByPeriod(events, "century");
  const periods = [
    ...groups.map((g) => ({ label: g.label, events: g.items.map((i) => i.event) })),
    ...(undated.length ? [{ label: t.undated, events: undated }] : []),
  ];
  return periods.flatMap((period) => [
    h(1, period.label),
    ...period.events.flatMap((event) => [
      h(2, `${event.title} — ${layers[event.layer] ?? event.layer}`),
      ...event.dates.flatMap((d): Block[] => [
        {
          kind: "fragment",
          ref: joined([historyDateLabel(d) || "—", d.variant && t.variant, d.holder, formatBookRef(d.address)]),
          text: d.quote,
        },
        ...(d.note ? [note(d.note)] : []),
      ]),
    ]),
  ]);
}
