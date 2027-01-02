import "server-only";
import { bookPath, formatBookRef, isBook } from "@/shared/addresses/book-query";
import { formatHadithRef, hadithPath } from "@/shared/addresses/hadith-query";
import { db } from "@/shared/db";
import type { Locale } from "@/shared/i18n";
import { getHadithTranslations } from "@/modules/hadith/server";
import { getAyahTranslations, getAyahTranslator } from "@/modules/quran/server";
import type { SourceHit } from "../assistant.types";
import { level } from "./assistant.sql";

export type TextRow = {
  address: string;
  text: string;
  work: string;
  title: string;
  short: string | null;
  canon: string;
  sunni: number | null;
  shia: number | null;
  whole?: boolean; // the word stands whole (with its prefixes), not inside another word
};

// The Arabic texts of these addresses. One that only has parts ("muslim.8")
// gets the text of its first part.
export async function textRows(addresses: string[]): Promise<Map<string, TextRow>> {
  const found = new Map<string, TextRow>();
  if (addresses.length === 0) return found;
  const { rows } = await db().query<TextRow & { asked: string }>(
    `SELECT DISTINCT ON (u.ad, t.address) u.ad::text AS asked, t.address::text, t.content AS text, w.id AS work,
            w.titles->>'ru' AS title, w.titles->>'ru-short' AS short, w.canon,
            w.authority_sunni AS sunni, w.authority_shia AS shia
     FROM unnest($1::extensions.ltree[]) AS u(ad)
     -- Descendants through addresses, whose GiST index serves <@ (texts has none).
     -- «OFFSET 0» keeps the order, as in quoteLinks: left to itself, the planner
     -- reads every Arabic text of the library (4 s against 0.01 s).
     CROSS JOIN LATERAL (SELECT address FROM addresses WHERE address <@ u.ad OFFSET 0) a
     CROSS JOIN LATERAL (SELECT address, version_id, content FROM texts WHERE address = a.address OFFSET 0) t
     JOIN text_versions v ON v.id = t.version_id AND v.status = 'published' AND v.is_primary AND v.language = 'ar'
     JOIN works w ON w.id = v.work_id
     ORDER BY u.ad, t.address`,
    [addresses],
  );
  for (const { asked, ...row } of rows) if (!found.has(asked)) found.set(asked, { ...row, address: asked });
  return found;
}

// Texts with their translations, names and links, ready for the page.
export async function sourceHits(rows: Map<string, TextRow>, locale: Locale): Promise<SourceHit[]> {
  const addresses = [...rows.keys()];
  const quran = addresses.filter((a) => a.startsWith("quran."));
  const [names, translation, hadithTranslations, translator] = await Promise.all([
    db().query<{ address: string; name: string }>(
      `SELECT a.address::text, s.names->>'translit' AS name FROM addresses a
       JOIN addresses s ON s.address = subpath(a.address, 0, 2) WHERE a.address = ANY ($1::extensions.ltree[])`,
      [quran],
    ),
    getAyahTranslations(quran, locale),
    getHadithTranslations(addresses.filter((a) => !a.startsWith("quran."))),
    quran.length ? getAyahTranslator(locale) : null,
  ]);
  const suraName = new Map(names.rows.map((r) => [r.address, r.name]));
  return [...rows.entries()].map(([address, row]): SourceHit => {
    const [work, ...rest] = address.split(".");
    const path = rest.map(Number);
    const common = { address, text: row.text, canon: row.canon, concepts: [] };
    if (work === "quran") {
      return {
        ...common,
        label: `${path[0]}:${path[1]}`,
        title: suraName.get(address) ?? "",
        href: `/quran/${path[0]}#${path[0]}-${path[1]}`,
        translation: translation.get(address) ?? null,
        translationLanguage: locale,
        translator,
        hadithTranslation: null,
        level: 1,
      };
    }
    return {
      ...common,
      label: isBook(work) ? formatBookRef(address) : formatHadithRef(address),
      title: row.short ?? row.title,
      href: isBook(work) ? bookPath(work, path) : hadithPath(work, path),
      translation: null,
      translationLanguage: null,
      translator: null,
      hadithTranslation: hadithTranslations.get(address) ?? null,
      level: level(row.sunni, row.shia),
    };
  });
}
