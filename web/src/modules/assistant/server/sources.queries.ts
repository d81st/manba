import "server-only";
import { bookPath, formatBookRef, isBook } from "@/shared/addresses/book-query";
import { db } from "@/shared/db";
import { getHadithTranslations } from "@/modules/hadith/server";
import { getAyahTranslations } from "@/modules/quran/server";
import type { Locale } from "@/shared/i18n";
import { formatHadithRef, hadithPath } from "@/shared/addresses/hadith-query";
import type { Concept, SourceHit } from "../assistant.types";
import { level, like, MAX_SOURCES, PER_CONCEPT } from "./assistant.sql";

type TextRow = {
  address: string;
  text: string;
  work: string;
  title: string;
  short: string | null;
  sunni: number | null;
  shia: number | null;
  whole?: boolean; // the word stands whole (with its prefixes), not inside another word
};

// Texts of the primary published Arabic versions whose search form has one
// of the patterns: in the Quran, or in the hadith collections (both in the
// trigram index, migration 012).
async function arabicTexts(category: "quran" | "hadith", patterns: string[]): Promise<TextRow[]> {
  if (patterns.length === 0) return [];
  const or = patterns.map((_, i) => `t.search_plain LIKE $${i + 1}`).join(" OR ");
  const versions =
    category === "quran"
      ? `v.work_id = 'quran' AND v.language = 'ar' AND v.kind = 'original'`
      : `v.is_primary AND v.language = 'ar' AND w.category = 'hadith'`;
  // A whole word: at a word start, after the prefixes و ف ب ل ك and the article.
  const whole = patterns.map((_, i) => `t.search_plain ~ ('(^| )[وفبلك]{0,2}(ال)?' || $${patterns.length + i + 1} || '( |$)')`).join(" OR ");
  const { rows } = await db().query<TextRow>(
    `SELECT * FROM (
       SELECT DISTINCT ON (t.address) t.address::text, t.content AS text, w.id AS work, w.titles->>'ru' AS title,
              w.titles->>'ru-short' AS short, w.authority_sunni AS sunni, w.authority_shia AS shia, (${whole}) AS whole
       FROM texts t
       JOIN text_versions v ON v.id = t.version_id AND v.status = 'published'
       JOIN works w ON w.id = v.work_id
       JOIN addresses a ON a.address = t.address AND a.level IN ('ayah', 'hadith', 'narration')
       WHERE (${or}) AND ${versions} AND search_indexed(t.version_id)
       ORDER BY t.address, v.is_primary DESC
       LIMIT ${PER_CONCEPT * 3}
     ) x ORDER BY whole DESC LIMIT ${PER_CONCEPT}`,
    [...patterns.map(like), ...patterns.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))],
  );
  // Where the word stands whole somewhere, the texts with it only inside other words are left out.
  return rows.some((r) => r.whole) ? rows.filter((r) => r.whole) : rows;
}

// Ayahs with a translation, in the language of the words, that has one of the stems.
async function translationAyahs(all: string[]): Promise<string[]> {
  const latin = (stem: string) => /^[a-z]/.test(stem);
  const found = await Promise.all([ayahsWithStems(all.filter((s) => !latin(s)), "ru"), ayahsWithStems(all.filter(latin), "en")]);
  return found.flat();
}

async function ayahsWithStems(all: string[], language: Locale): Promise<string[]> {
  // Short Russian stems ("пост", "убил") meet too many unrelated words of the
  // translation. English has no prefixes: a stem is searched from the start of
  // a word, and one of three letters ("war") only as a whole word.
  const stems = language === "ru" ? all.filter((s) => s.length >= 5) : all;
  if (stems.length === 0) return [];
  const or = stems
    .map((_, i) => `(t.search_plain LIKE $${2 * i + 1} AND (' ' || t.search_plain || ' ') LIKE $${2 * i + 2})`)
    .join(" OR ");
  const { rows } = await db().query<{ address: string }>(
    `SELECT DISTINCT t.address::text FROM texts t
     WHERE t.version_id IN (SELECT id FROM text_versions WHERE work_id = 'quran' AND language = '${language}'
                            AND kind = 'translation' AND status = 'published')
       AND (${or}) AND search_indexed(t.version_id)
     LIMIT ${PER_CONCEPT}`,
    stems.flatMap((s) => [like(s), language === "ru" ? like(s) : like(s.length > 3 ? ` ${s}` : ` ${s} `)]),
  );
  return rows.map((r) => r.address);
}

export async function sources(concepts: Concept[], refs: string[], locale: Locale) {
  const hits = new Map<string, { row?: TextRow; concepts: Set<number> }>();
  const add = (address: string, i: number | null, row?: TextRow) => {
    const hit = hits.get(address) ?? { concepts: new Set<number>() };
    if (row) hit.row = row;
    if (i !== null) hit.concepts.add(i);
    hits.set(address, hit);
  };
  for (const address of refs) add(address, null);
  await Promise.all(
    concepts.map(async (c, i) => {
      const [quran, hadith, translated] = await Promise.all([arabicTexts("quran", c.ar), arabicTexts("hadith", c.ar), translationAyahs(c.plain)]);
      for (const row of [...quran, ...hadith]) add(row.address, i, row);
      for (const address of translated) add(address, i);
    }),
  );
  // Texts of what was found only by reference or by the translation.
  const missing = [...hits.entries()].filter(([, h]) => !h.row).map(([a]) => a);
  if (missing.length) {
    const { rows } = await db().query<TextRow>(
      `SELECT DISTINCT ON (t.address) t.address::text, t.content AS text, w.id AS work, w.titles->>'ru' AS title,
              w.titles->>'ru-short' AS short, w.authority_sunni AS sunni, w.authority_shia AS shia
       FROM unnest($1::extensions.ltree[]) AS u(ad)
       -- Descendants through addresses, whose GiST index serves <@ (texts has none).
       JOIN addresses a ON a.address <@ u.ad
       JOIN texts t ON t.address = a.address
       JOIN text_versions v ON v.id = t.version_id AND v.status = 'published' AND v.is_primary AND v.language = 'ar'
       JOIN works w ON w.id = v.work_id
       ORDER BY t.address`,
      [missing],
    );
    for (const row of rows) {
      const top = missing.find((m) => row.address === m || row.address.startsWith(`${m}.`));
      if (top) hits.set(top, { ...hits.get(top)!, row: { ...row, address: top } });
    }
  }
  const quranAddresses = [...hits.keys()].filter((a) => a.startsWith("quran."));
  const hadithAddresses = [...hits.keys()].filter((a) => !a.startsWith("quran."));
  const [names, translation, hadithTranslations] = await Promise.all([
    db().query<{ address: string; name: string }>(
      `SELECT a.address::text, s.names->>'translit' AS name FROM addresses a
       JOIN addresses s ON s.address = subpath(a.address, 0, 2) WHERE a.address = ANY ($1::extensions.ltree[])`,
      [quranAddresses],
    ),
    getAyahTranslations(quranAddresses, locale),
    getHadithTranslations(hadithAddresses),
  ]);
  const suraName = new Map(names.rows.map((r) => [r.address, r.name]));
  const all: SourceHit[] = [...hits.entries()].flatMap(([address, h]): SourceHit[] => {
    if (!h.row) return [];
    const work = address.split(".")[0];
    const path = address.split(".").slice(1).map(Number);
    if (work === "quran") {
      return [{
        address,
        label: `${path[0]}:${path[1]}`,
        title: suraName.get(address) ?? "",
        href: `/quran/${path[0]}#${path[0]}-${path[1]}`,
        text: h.row.text,
        translation: translation.get(address) ?? null,
        translationLanguage: locale,
        hadithTranslation: null,
        level: 1,
        concepts: [...h.concepts],
      }];
    }
    return [{
      address,
      label: isBook(work) ? formatBookRef(address) : formatHadithRef(address),
      title: h.row.short ?? h.row.title,
      href: isBook(work) ? bookPath(work, path) : hadithPath(work, path),
      text: h.row.text,
      translation: null,
      translationLanguage: null,
      hadithTranslation: hadithTranslations.get(address) ?? null,
      level: level(h.row.sunni, h.row.shia),
      concepts: [...h.concepts],
    }];
  });
  // Named references first, then more words of the question matched, then the
  // authority of the source.
  const rank = (s: SourceHit) => [refs.includes(s.address) ? 0 : 1, -s.concepts.length, s.level ?? 99] as const;
  const order = (a: SourceHit, b: SourceHit) => {
    const [x, y] = [rank(a), rank(b)];
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a.address.localeCompare(b.address, "en", { numeric: true });
  };
  return {
    quran: all.filter((s) => s.address.startsWith("quran.")).sort(order).slice(0, MAX_SOURCES),
    hadith: all.filter((s) => !s.address.startsWith("quran.")).sort(order).slice(0, MAX_SOURCES),
  };
}
