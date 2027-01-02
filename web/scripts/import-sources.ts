// Loads bundled source files into the library: once per source version.
// Runs before the site starts, after the migrations. A load that already
// happened (same import_batches.key) is skipped, so restarts change nothing.
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { databaseConnection } from "../src/shared/db-ssl.mjs";
import { searchKey } from "../src/shared/text/arabic.ts";
import { type Numbering, parseOpenitiHadith } from "../src/shared/import/openiti-hadith.ts";
import { parseOpenitiNumbered } from "../src/shared/import/openiti-numbered.ts";
import { parseOpenitiKafi } from "../src/shared/import/openiti-kafi.ts";
import { parseOpenitiNarrations } from "../src/shared/import/openiti-narrations.ts";
import { type PagesOptions, parseOpenitiPages } from "../src/shared/import/openiti-pages.ts";
import { parseOpenitiTafsir } from "../src/shared/import/openiti-tafsir.ts";
import { fadailToAnnotated, masahifToAnnotated } from "../src/shared/import/openiti-jk.ts";
import { parseOpenitiRunning } from "../src/shared/import/openiti-running.ts";
import { mustadrakToNumbered } from "../src/shared/import/openiti-mustadrak.ts";
import { fixBrokenLinks, stripTags } from "../src/shared/import/openiti-html.ts";
import { parseTanzil } from "../src/shared/import/tanzil.ts";
import { latinKey, plainKey } from "../src/shared/text/plain-key.ts";
import { markTranslation, translationWords } from "../src/modules/quran/quran.translation-markup.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data", "sources");
const ACTOR = "import:tanzil";
const RETRIEVED_AT = "2026-10-17";

// pg sends JS arrays as Postgres arrays, so JSON values go as strings.
const json = (value: unknown) => JSON.stringify(value);

async function importTanzil(client: pg.Client) {
  const dir = join(DATA_DIR, "tanzil");
  const data = parseTanzil(
    readFileSync(join(dir, "quran-uthmani.xml"), "utf8"),
    readFileSync(join(dir, "quran-data.xml"), "utf8"),
  );
  const key = `tanzil:quran-uthmani:${data.textVersion}`;

  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${key} is already loaded.`);
    return;
  }

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at) VALUES
         ('tanzil.quran-uthmani', 'Tanzil Quran Text (Uthmani)', 'https://tanzil.net', 'CC BY 3.0', $1, $2, $5),
         ('tanzil.quran-data', 'Tanzil Quran Metadata', 'https://tanzil.net/docs/quran_metadata', 'CC BY', $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [data.notice, data.textVersion, data.metaNotice, data.metaVersion, RETRIEVED_AT],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary)
       VALUES ($1, 'tanzil.quran-uthmani', $2, $3) RETURNING id`,
      [
        key,
        ACTOR,
        json({ suras: data.suras.length, segments: data.segments.length, divisions: data.divisions.length }),
      ],
    );
    const batchId = batch.rows[0].id;

    await client.query(
      `INSERT INTO works (id, canon, category, titles, levels, authority_sunni, authority_shia, status)
       VALUES ('quran', 'common', 'quran', $1, $2, 1, 1, 'published')
       ON CONFLICT (id) DO NOTHING`,
      [
        json({ ar: "القرآن الكريم", ru: "Коран" }),
        json([
          { key: "sura", names: { ar: "سورة", ru: "сура" } },
          { key: "ayah", names: { ar: "آية", ru: "аят" } },
        ]),
      ],
    );

    // Containers: one address per sura.
    await client.query(
      `INSERT INTO addresses (address, work_id, level, names, batch_id)
       SELECT a::extensions.ltree, 'quran', 'sura', n, $3
       FROM unnest($1::text[], $2::jsonb[]) AS t(a, n)`,
      [data.suras.map((s) => s.address), data.suras.map((s) => JSON.stringify(s.names)), batchId],
    );
    // Citable segments: basmalas and ayahs in reading order.
    await client.query(
      `INSERT INTO addresses (address, work_id, level, ordinal, batch_id)
       SELECT a::extensions.ltree, 'quran', l, o, $4
       FROM unnest($1::text[], $2::text[], $3::int[]) AS t(a, l, o)`,
      [
        data.segments.map((s) => s.address),
        data.segments.map((s) => s.level),
        data.segments.map((s) => s.ordinal),
        batchId,
      ],
    );

    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, riwaya, script, source_id, verification, is_primary, status, batch_id)
       VALUES ('quran.ar.hafs', 'quran', 'ar', 'original', $1, 'hafs', 'uthmani',
               'tanzil.quran-uthmani', 'source_verified', true, 'draft', $2)`,
      [`Хафс от Асима, письмо усмани (Tanzil ${data.textVersion})`, batchId],
    );
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, 'quran.ar.hafs', c, p, $4
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)`,
      [
        data.segments.map((s) => s.address),
        data.segments.map((s) => s.text),
        data.segments.map((s) => searchKey(s.text)),
        batchId,
      ],
    );
    // Published only after every text is in place.
    await client.query("UPDATE text_versions SET status = 'published' WHERE id = 'quran.ar.hafs'");

    await client.query(
      `INSERT INTO divisions (work_id, scheme, number, starts_at, source_id, batch_id)
       SELECT 'quran', s, n, a::extensions.ltree, 'tanzil.quran-data', $4
       FROM unnest($1::text[], $2::int[], $3::text[]) AS t(s, n, a)`,
      [
        data.divisions.map((d) => d.scheme),
        data.divisions.map((d) => d.number),
        data.divisions.map((d) => d.startsAt),
        batchId,
      ],
    );

    // Place and order of revelation as given by Tanzil: the traditional view.
    // Research chronologies are added later as separate rows beside it.
    const note = "Данные Tanzil (традиционная классификация)";
    await client.query(
      `INSERT INTO classifications (address, kind, value, recognition, source_id, note, batch_id)
       SELECT a::extensions.ltree, k, v, 'tradition', 'tanzil.quran-data', $4, $5
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, k, v)`,
      [
        data.suras.flatMap((s) => [s.address, s.address]),
        data.suras.flatMap(() => ["revelation_place", "revelation_order"]),
        data.suras.flatMap((s) => [s.revelationPlace, String(s.revelationOrder)]),
        note,
        batchId,
      ],
    );

    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, 'Загрузка текста Корана из Tanzil', $3)`,
      [key, json({ batchId, version: "quran.ar.hafs", segments: data.segments.length }), ACTOR],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${key} (${data.segments.length} segments).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// The same Hafs text in standard (imlaei) spelling, for search: people type
// words the usual way, which the Uthmani script often spells differently.
// Optional: loaded when data/sources/tanzil/quran-simple.xml is present.
async function importTanzilSimple(client: pg.Client) {
  const dir = join(DATA_DIR, "tanzil");
  const file = join(dir, "quran-simple.xml");
  if (!existsSync(file)) return;
  const data = parseTanzil(readFileSync(file, "utf8"), readFileSync(join(dir, "quran-data.xml"), "utf8"));
  const key = `tanzil:quran-simple:${data.textVersion}`;

  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${key} is already loaded.`);
    return;
  }

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ('tanzil.quran-simple', 'Tanzil Quran Text (Simple)', 'https://tanzil.net', 'CC BY 3.0', $1, $2, $3)
       ON CONFLICT (id) DO NOTHING`,
      [data.notice, data.textVersion, RETRIEVED_AT],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary)
       VALUES ($1, 'tanzil.quran-simple', $2, $3) RETURNING id`,
      [key, ACTOR, json({ segments: data.segments.length })],
    );
    const batchId = batch.rows[0].id;
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, riwaya, script, source_id, verification, is_primary, status, batch_id)
       VALUES ('quran.ar.hafs-simple', 'quran', 'ar', 'original', $1, 'hafs', 'imlaei',
               'tanzil.quran-simple', 'source_verified', false, 'draft', $2)`,
      [`Хафс от Асима, обычное письмо (Tanzil Simple ${data.textVersion})`, batchId],
    );
    // Addresses come from the Uthmani load; a missing one fails the foreign key.
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, 'quran.ar.hafs-simple', c, p, $4
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)`,
      [
        data.segments.map((s) => s.address),
        data.segments.map((s) => s.text),
        data.segments.map((s) => searchKey(s.text)),
        batchId,
      ],
    );
    await client.query("UPDATE text_versions SET status = 'published' WHERE id = 'quran.ar.hafs-simple'");
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, 'Текст Корана в обычном письме для поиска', $3)`,
      [key, json({ batchId, version: "quran.ar.hafs-simple", segments: data.segments.length }), ACTOR],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${key} (${data.segments.length} segments).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// A hadith collection from the OpenITI corpus, in one of two layouts.
type HadithSource = {
  file: string; // in data/sources/openiti, kept byte for byte
  layout: "shamela" | "narrations" | "kafi" | "running" | "pages" | "tafsir" | "numbered";
  // A rough JK export is first rewritten into the annotated layout (openiti-jk.ts).
  transform?: (text: string) => string;
  pages?: PagesOptions; // options of the "pages" layout
  key: string;
  sourceId: string;
  sourceTitle: string;
  sourceVersion: string;
  notice: string;
  sourceUrl?: string; // the OpenITI repository, when not 0275AH
  work: {
    id: string;
    category?: "hadith" | "sira" | "tafsir" | "qiraat" | "history" | "sciences" | "theology" | "fiqh"; // hadith by default
    canon: "sunni" | "shia" | "common";
    titles: Record<string, string>;
    authoritySunni: number | null;
    authorityShia?: number;
  };
  versionId: string;
  versionTitle: string;
  minItems: number; // the load stops if fewer texts are recognised
  retrievedAt: string;
};

const OPENITI_LICENSE = "CC BY-NC-SA 4.0";
const OPENITI_CITATION =
  "Romanov, Maxim, and Masoumeh Seydi. OpenITI: A Machine-Readable Corpus of Islamicate Texts. Zenodo. doi:10.5281/zenodo.3082463";

const BUKHARI: HadithSource = {
  file: "0256Bukhari.Sahih.Shamela0001681-ara1",
  layout: "shamela",
  key: "openiti:0256Bukhari.Sahih.Shamela0001681-ara1:44e1c36",
  sourceId: "openiti.bukhari-shamela0001681",
  sourceTitle: "OpenITI · 0256Bukhari.Sahih.Shamela0001681-ara1",
  sourceVersion: "OpenITI/0275AH 44e1c36 (2025-11-28)",
  notice: `${OPENITI_CITATION}. Text: 0256Bukhari.Sahih.Shamela0001681-ara1 — Sahih al-Bukhari, ed. Muhammad Zuhayr al-Nasir, Dar Tawq al-Najat, 1422 AH, with the numbering of Muhammad Fu'ad Abd al-Baqi. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: { id: "bukhari", canon: "sunni", titles: { ar: "صحيح البخاري", ru: "Сахих аль-Бухари", "ru-short": "аль-Бухари" }, authoritySunni: 2 },
  versionId: "bukhari.ar.tawq-najat",
  versionTitle: "Арабский текст: изд. Дар Таук ан-Наджат (1422 г. х.), нумерация М. Ф. Абд аль-Баки (OpenITI)",
  minItems: 7000,
  retrievedAt: "2026-10-18",
};

const MUSLIM: HadithSource = {
  file: "0261Muslim.Sahih.JK000109-ara1",
  layout: "narrations",
  key: "openiti:0261Muslim.Sahih.JK000109-ara1:44e1c36",
  sourceId: "openiti.muslim-jk000109",
  sourceTitle: "OpenITI · 0261Muslim.Sahih.JK000109-ara1",
  sourceVersion: "OpenITI/0275AH 44e1c36 (2025-11-28)",
  notice: `${OPENITI_CITATION}. Text: 0261Muslim.Sahih.JK000109-ara1 — Sahih Muslim, ed. Muhammad Fu'ad Abd al-Baqi, Dar Ihya al-Turath al-Arabi, Beirut (al-Jami' al-Kabir export), with the editor's numbering. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  // Level 2 like al-Bukhari until a specialist confirms the levels (docs/PLAN.md).
  work: { id: "muslim", canon: "sunni", titles: { ar: "صحيح مسلم", ru: "Сахих Муслим", "ru-short": "Муслим" }, authoritySunni: 2 },
  versionId: "muslim.ar.ihya-turath",
  retrievedAt: "2026-10-23",
  versionTitle: "Арабский текст: изд. Дар Ихья ат-Турас аль-Араби (Бейрут), под ред. и с нумерацией М. Ф. Абд аль-Баки (OpenITI)",
  minItems: 7000,
};

// The four Sunan, each in the edition whose numbering is the one in common
// use (Abd al-Baqi numbered only Ibn Majah of them).
const OPENITI_COMMITS = { "0275AH": "44e1c36 (2025-11-28)", "0300AH": "01a1544 (2025-11-28)", "0325AH": "089e665 (2025-12-01)" };

function sunan(options: {
  file: string;
  repo: keyof typeof OPENITI_COMMITS;
  edition: string;
  work: HadithSource["work"];
  versionId: string;
  versionTitle: string;
  minItems: number;
}): HadithSource {
  const uri = options.file.replace(/\.(?:mARkdown|completed)$/, "");
  const commit = OPENITI_COMMITS[options.repo];
  return {
    file: options.file,
    layout: "narrations",
    key: `openiti:${uri}:${commit.split(" ")[0]}`,
    sourceId: `openiti.${options.work.id.replace(/_/g, "-")}-${uri.split(".").pop()!.replace(/-ara\d+$/, "").toLowerCase()}`,
    sourceTitle: `OpenITI · ${uri}`,
    sourceVersion: `OpenITI/${options.repo} ${commit}`,
    notice: `${OPENITI_CITATION}. Text: ${uri} — ${options.edition} (al-Jami' al-Kabir export), with the edition's numbering. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
    work: options.work,
    versionId: options.versionId,
    versionTitle: options.versionTitle,
    minItems: options.minItems,
    retrievedAt: "2026-10-23",
  };
}

// Level 3 for the Sunan until a specialist confirms the levels (docs/PLAN.md).
const ABU_DAWUD = sunan({
  file: "0275AbuDawudSijistani.Sunan.JK000142-ara1",
  repo: "0275AH",
  edition: "Sunan Abi Dawud, ed. Muhammad Muhyi al-Din Abd al-Hamid, Dar al-Fikr",
  work: {
    id: "abu_dawud",
    canon: "sunni",
    titles: { ar: "سنن أبي داود", ru: "Сунан Абу Дауда", "ru-short": "Абу Дауд" },
    authoritySunni: 3,
  },
  versionId: "abu_dawud.ar.abd-al-hamid",
  versionTitle: "Арабский текст: изд. Мухаммада Мухйи ад-Дина Абд аль-Хамида (Дар аль-Фикр), его нумерация (OpenITI)",
  minItems: 5000,
});
const TIRMIDHI = sunan({
  file: "0279Tirmidhi.Sunan.JK000140-ara1.completed",
  repo: "0300AH",
  edition: "Sunan al-Tirmidhi (al-Jami'), ed. Ahmad Muhammad Shakir et al., Dar Ihya al-Turath al-Arabi",
  work: {
    id: "tirmidhi",
    canon: "sunni",
    titles: { ar: "سنن الترمذي", ru: "Сунан ат-Тирмизи", "ru-short": "ат-Тирмизи" },
    authoritySunni: 3,
  },
  versionId: "tirmidhi.ar.shakir",
  versionTitle: "Арабский текст: изд. Ахмада Мухаммада Шакира и др. (Дар Ихья ат-Турас аль-Араби), нумерация издания (OpenITI)",
  minItems: 3900,
});
const NASAI = sunan({
  file: "0303Nasai.SunanSughra.JK000130-ara1.mARkdown",
  repo: "0325AH",
  edition: "al-Mujtaba (Sunan al-Nasa'i al-Sughra), ed. Abd al-Fattah Abu Ghudda, Maktab al-Matbu'at al-Islamiyya, Aleppo",
  work: {
    id: "nasai",
    canon: "sunni",
    titles: { ar: "سنن النسائي", ru: "Сунан ан-Насаи", "ru-short": "ан-Насаи" },
    authoritySunni: 3,
  },
  versionId: "nasai.ar.abu-ghudda",
  versionTitle: "Арабский текст «аль-Муджтаба»: изд. Абд аль-Фаттаха Абу Гудды (Халеб), его нумерация (OpenITI)",
  minItems: 5700,
});
const IBN_MAJAH = sunan({
  file: "0273IbnMaja.Sunan.JK000141-ara1",
  repo: "0275AH",
  edition: "Sunan Ibn Majah, ed. Muhammad Fu'ad Abd al-Baqi, Dar al-Fikr",
  work: {
    id: "ibn_majah",
    canon: "sunni",
    titles: { ar: "سنن ابن ماجه", ru: "Сунан Ибн Маджи", "ru-short": "Ибн Маджа" },
    authoritySunni: 3,
  },
  versionId: "ibn_majah.ar.abd-al-baqi",
  versionTitle: "Арабский текст: изд. М. Ф. Абд аль-Баки (Дар аль-Фикр), его нумерация (OpenITI)",
  minItems: 4300,
});

// The Musnad of Ahmad ibn Hanbal in al-Arna'ut's edition, numbered straight
// through (1-27647); hadiths the editors added are "N/k", address ahmad.N.k.
// Level 4 for the Sunni canon until a specialist confirms the levels.
const AHMAD: HadithSource = {
  file: "0241IbnHanbal.Musnad.Shamela0025794-ara1.mARkdown",
  layout: "running",
  key: "openiti:0241IbnHanbal.Musnad.Shamela0025794-ara1:0cc00c0",
  sourceId: "openiti.ahmad-shamela0025794",
  sourceTitle: "OpenITI · 0241IbnHanbal.Musnad.Shamela0025794-ara1",
  sourceVersion: "OpenITI/0250AH 0cc00c0 (2025-11-28)",
  notice: `${OPENITI_CITATION}. Text: 0241IbnHanbal.Musnad.Shamela0025794-ara1 — Musnad Ahmad ibn Hanbal, ed. Shu'ayb al-Arna'ut, Adil Murshid et al., Mu'assasat al-Risala, Beirut, 1995-2001, with the edition's numbering. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ahmad",
    canon: "sunni",
    titles: { ar: "مسند أحمد", ru: "Муснад Ахмада", "ru-short": "Ахмад" },
    authoritySunni: 4,
  },
  versionId: "ahmad.ar.arnaut",
  versionTitle: "Арабский текст: изд. Шуайба аль-Арнаута, Адиля Муршида и др. («Муассасат ар-Рисаля», Бейрут, 1995–2001), нумерация издания (OpenITI)",
  minItems: 27000,
  retrievedAt: "2026-10-24",
};

// al-Kafi, the first of the four Shia books: hadiths are numbered inside each
// chapter, so the address is book.chapter.number (docs/ADDRESSES.md). Level 2
// for the Shia canon until a specialist confirms the levels (docs/PLAN.md).
const KAFI: HadithSource = {
  file: "0329IbnYacqubKulayni.Kafi.Shia001122Vols-ara1.mARkdown",
  layout: "kafi",
  // Links around some Quran quotations broke over lines (openiti-html.ts).
  transform: (text) => fixBrokenLinks(text).text,
  key: "openiti:0329IbnYacqubKulayni.Kafi.Shia001122Vols-ara1:3f52b87",
  sourceId: "openiti.kafi-shia001122vols",
  sourceTitle: "OpenITI · 0329IbnYacqubKulayni.Kafi.Shia001122Vols-ara1",
  sourceVersion: "OpenITI/0350AH 3f52b87 (2025-11-28)",
  notice: `${OPENITI_CITATION}. Text: 0329IbnYacqubKulayni.Kafi.Shia001122Vols-ara1 — al-Kafi of al-Kulayni, ed. Ali Akbar al-Ghaffari, Dar al-Kutub al-Islamiyya, Tehran, 1968 (8 vols). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "kafi",
    canon: "shia",
    titles: { ar: "الكافي", ru: "аль-Кафи", "ru-short": "аль-Кафи" },
    authoritySunni: null,
    authorityShia: 2,
  },
  versionId: "kafi.ar.ghaffari",
  versionTitle: "Арабский текст: изд. Али Акбара аль-Гаффари (Дар аль-Кутуб аль-Исламийя, Тегеран, 1968), нумерация хадисов внутри глав (OpenITI)",
  minItems: 15000,
  retrievedAt: "2026-10-24",
};

// What both layouts give the loader: a text per address, in reading order.
type HadithItem = {
  path: number[]; // [number] or [number, narration]
  ordinal: number;
  book: number;
  chapter: number;
  paragraphs: string[];
  numbering: Numbering;
};
type PreparedCollection = {
  books: { number: number; title: string }[];
  chapters: { book: number; index: number; title: string; intro: string[] }[];
  items: HadithItem[];
  containers: { path: number[]; level: string }[]; // addresses that group texts: a hadith, a book, a chapter
  unnumbered: { book: number; chapter: number; paragraphs: string[] }[];
  levels: { key: string; names: Record<string, string> }[];
  summary: Record<string, unknown>;
  missing: number;
  // A commentary: the ayahs each of its texts comments on (quran addresses).
  commentary?: { path: number[]; ayahs: string[] }[];
};

const HADITH_LEVEL = { key: "hadith", names: { ar: "حديث", ru: "хадис" } };
const NARRATION_LEVEL = { key: "narration", names: { ar: "رواية", ru: "передача" } };
const BOOK_LEVEL = { key: "book", names: { ar: "كتاب", ru: "книга" } };
const CHAPTER_LEVEL = { key: "chapter", names: { ar: "باب", ru: "глава" } };
const VOLUME_LEVEL = { key: "volume", names: { ar: "جزء", ru: "том" } };
const PAGE_LEVEL = { key: "page", names: { ar: "صفحة", ru: "страница" } };
const PASSAGE_LEVEL = { key: "passage", names: { ar: "مقطع", ru: "отрывок" } };
const SURA_LEVEL = { key: "sura", names: { ar: "سورة", ru: "сура" } };
const COMMENT_LEVEL = { key: "comment", names: { ar: "تفسير", ru: "толкование" } };

function prepare(src: HadithSource, text: string, ayahCounts: number[] = []): PreparedCollection {
  if (src.layout === "tafsir") {
    // Surahs as books (0: the author's introduction), each comment its own
    // chapter, headed by the ayahs it quotes. A comment is surah.first-ayah;
    // a second comment on the same ayah (the commentator splits it) is surah.ayah.2.
    const data = parseOpenitiTafsir(text, ayahCounts);
    const items: HadithItem[] = [];
    const chapters: PreparedCollection["chapters"] = [];
    const commentary: { path: number[]; ayahs: string[] }[] = [];
    data.intro.forEach((part) => {
      chapters.push({ book: 0, index: part.index, title: part.title, intro: [] });
      items.push({ path: [0, part.index], ordinal: items.length + 1, book: 0, chapter: part.index, paragraphs: part.paragraphs, numbering: "marker" });
    });
    const used = new Set<string>();
    for (const c of data.comments) {
      const index = chapters.filter((ch) => ch.book === c.sura).length + 1;
      const path = used.has(`${c.sura}.${c.from}`) ? [c.sura, c.from, 2] : [c.sura, c.from];
      used.add(`${c.sura}.${c.from}`);
      chapters.push({ book: c.sura, index, title: c.heading, intro: [] });
      items.push({ path, ordinal: items.length + 1, book: c.sura, chapter: index, paragraphs: c.paragraphs, numbering: "marker" });
      if (c.ayahs.length) commentary.push({ path, ayahs: c.ayahs.map((a) => `quran.${c.sura}.${a}`) });
    }
    return {
      books: [{ number: 0, title: "" }, ...data.surahs.map((s) => ({ number: s.sura, title: s.title }))],
      chapters,
      items,
      containers: [{ path: [0], level: "intro" }, ...data.surahs.map((s) => ({ path: [s.sura], level: "sura" }))],
      unnumbered: [],
      levels: [SURA_LEVEL, COMMENT_LEVEL],
      summary: { ...data.report, intro: data.intro.length },
      missing: data.report.uncovered.reduce((n, u) => n + u.ayahs.length, 0),
      commentary,
    };
  }
  if (src.layout === "pages") {
    // Sections of the book as books, its chapters as chapters; a text is a
    // piece of a printed page: volume.page.piece.
    const data = parseOpenitiPages(text, src.pages);
    const pages = [...new Set(data.pieces.map((p) => `${p.volume}.${p.page}`))].map((k) => k.split(".").map(Number));
    return {
      books: data.sections,
      chapters: data.chapters.map((c) => ({ book: c.section, index: c.index, title: c.title, intro: [] })),
      items: data.pieces.map((p) => ({
        path: [p.volume, p.page, p.piece],
        ordinal: p.ordinal,
        book: p.section,
        chapter: p.chapter,
        paragraphs: p.paragraphs,
        numbering: "marker",
      })),
      containers: [
        ...data.report.volumes.map((v) => ({ path: [v.volume], level: "volume" })),
        ...pages.map((path) => ({ path, level: "page" })),
      ],
      unnumbered: [],
      levels: [VOLUME_LEVEL, PAGE_LEVEL, PASSAGE_LEVEL],
      summary: { sections: data.sections.length, chapters: data.chapters.length, ...data.report, gaps: data.report.gaps.length, repairs: data.report.repairs },
      missing: 0,
    };
  }
  if (src.layout === "kafi") {
    const data = parseOpenitiKafi(text);
    const report = data.report;
    return {
      books: data.books,
      chapters: data.chapters,
      items: data.hadiths.map((h) => ({
        path: [h.book, h.chapter, h.number],
        ordinal: h.ordinal,
        book: h.book,
        chapter: h.chapter,
        paragraphs: h.paragraphs,
        numbering: "marker",
      })),
      containers: [
        ...data.books.map((b) => ({ path: [b.number], level: "book" })),
        ...data.chapters.map((c) => ({ path: [c.book, c.index], level: "chapter" })),
      ],
      unnumbered: [],
      levels: [BOOK_LEVEL, CHAPTER_LEVEL, HADITH_LEVEL],
      summary: {
        books: data.books.length,
        chapters: data.chapters.length,
        hadiths: report.hadiths,
        inline: report.inline,
        gaps: report.gaps.reduce((sum, g) => sum + g.numbers.length, 0),
        ignored: report.ignored.length,
        runOn: report.runOn,
      },
      missing: report.gaps.reduce((sum, g) => sum + g.numbers.length, 0),
    };
  }
  if (src.layout === "running") {
    const data = parseOpenitiRunning(text);
    const report = data.report;
    return {
      books: data.books,
      chapters: data.chapters,
      items: data.hadiths.map((h) => ({
        path: h.part === null ? [h.number] : [h.number, h.part],
        ordinal: h.ordinal,
        book: h.book,
        chapter: h.chapter,
        paragraphs: h.paragraphs,
        numbering: "marker",
      })),
      containers: [],
      unnumbered: [],
      levels: [HADITH_LEVEL],
      summary: {
        books: data.books.length,
        chapters: data.chapters.length,
        hadiths: report.hadiths,
        inline: report.inline,
        missing: report.missing,
        ignored: report.ignored.length,
        parts: report.parts,
        bullets: report.bullets,
        footnotes: report.footnotes,
      },
      missing: report.missing.length,
    };
  }
  if (src.layout === "shamela" || src.layout === "numbered") {
    const data = src.layout === "numbered" ? parseOpenitiNumbered(text) : parseOpenitiHadith(text);
    const report = data.report;
    return {
      books: data.books,
      chapters: data.chapters,
      items: data.hadiths.map((h) => ({ ...h, path: [h.number] })),
      containers: [],
      unnumbered: report.unassigned,
      levels: [HADITH_LEVEL],
      summary: {
        books: data.books.length,
        chapters: data.chapters.length,
        hadiths: data.hadiths.length,
        markers: report.markers,
        inferredGap: report.inferredGap,
        inferredDisplaced: report.inferredDisplaced,
        missing: report.missing,
        appended: report.appended,
        unassigned: report.unassigned.length,
      },
      missing: report.missing.length,
    };
  }
  const data = parseOpenitiNarrations(text);
  const report = data.report;
  // Narrations get their own addresses only where a number has several.
  const nested = data.narrations.some((n) => n.variant > 1);
  return {
    books: data.books,
    chapters: data.chapters,
    items: data.narrations.map((n) => ({
      path: nested ? [n.number, n.variant] : [n.number],
      ordinal: n.ordinal,
      book: n.book,
      chapter: n.chapter,
      paragraphs: n.paragraphs,
      numbering: "marker",
    })),
    containers: nested ? [...new Set(data.narrations.map((n) => n.number))].map((n) => ({ path: [n], level: "hadith" })) : [],
    unnumbered: [],
    levels: nested ? [HADITH_LEVEL, NARRATION_LEVEL] : [HADITH_LEVEL],
    summary: {
      books: data.books.length,
      chapters: data.chapters.length,
      narrations: report.narrations,
      numbers: report.numbers,
      missing: report.missing,
      backReferences: report.backReferences.length,
      glued: report.glued,
      numberedHeadings: report.numberedHeadings.length,
      textHeadings: report.textHeadings.length,
      inferredBooks: report.inferredBooks,
      repeatMarks: report.repeatMarks,
      appended: report.appended,
    },
    missing: report.missing.length,
  };
}

async function importOpenitiHadith(client: pg.Client, src: HadithSource) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  // A commentary is checked against the surahs' ayah counts of the loaded Quran.
  const counts = src.layout === "tafsir"
    ? await client.query<{ sura: number; ayahs: number }>(
        `SELECT split_part(address::text, '.', 2)::int AS sura, count(*)::int AS ayahs
         FROM addresses WHERE work_id = 'quran' AND level = 'ayah' GROUP BY 1 ORDER BY 1`,
      )
    : null;
  const ayahCounts = counts ? [0, ...counts.rows.map((r) => r.ayahs)] : [];
  const raw = readFileSync(join(DATA_DIR, "openiti", src.file), "utf8");
  const data = prepare(src, src.transform ? src.transform(raw) : raw, ayahCounts);
  if (data.items.length < src.minItems) {
    throw new Error(`${src.file}: only ${data.items.length} texts recognised`);
  }
  const address = (path: number[]) => [src.work.id, ...path].join(".");
  const content = (paragraphs: string[]) => paragraphs.join("\n\n");
  const items = data.items;

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ($1, $2, $7, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [
        src.sourceId,
        src.sourceTitle,
        OPENITI_LICENSE,
        src.notice,
        src.sourceVersion,
        src.retrievedAt,
        src.sourceUrl ?? "https://github.com/OpenITI/0275AH",
      ],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, 'import:openiti', $3) RETURNING id`,
      [src.key, src.sourceId, json(data.summary)],
    );
    const batchId = batch.rows[0].id;

    await client.query(
      `INSERT INTO works (id, canon, category, titles, levels, authority_sunni, authority_shia, status)
       VALUES ($1, $2, $7, $3, $4, $5, $6, 'published')
       ON CONFLICT (id) DO NOTHING`,
      [
        src.work.id,
        src.work.canon,
        json(src.work.titles),
        json(data.levels),
        src.work.authoritySunni,
        src.work.authorityShia ?? null,
        src.work.category ?? "hadith",
      ],
    );
    // Containers: a hadith number that groups its narrations, a book, a chapter.
    await client.query(
      `INSERT INTO addresses (address, work_id, level, batch_id)
       SELECT a::extensions.ltree, $3, l, $4 FROM unnest($1::text[], $2::text[]) AS t(a, l)`,
      [data.containers.map((c) => address(c.path)), data.containers.map((c) => c.level), src.work.id, batchId],
    );
    const level = data.levels[data.levels.length - 1].key;
    await client.query(
      `INSERT INTO addresses (address, work_id, level, ordinal, batch_id)
       SELECT a::extensions.ltree, $3, $4, o, $5 FROM unnest($1::text[], $2::int[]) AS t(a, o)`,
      [items.map((h) => address(h.path)), items.map((h) => h.ordinal), src.work.id, level, batchId],
    );
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, source_id, verification, is_primary, status, batch_id)
       VALUES ($1, $2, 'ar', 'original', $3, $4, 'unverified', true, 'draft', $5)`,
      [src.versionId, src.work.id, src.versionTitle, src.sourceId, batchId],
    );
    const texts = items.map((h) => content(h.paragraphs));
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, $4, c, p, $5
       FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)`,
      [
        items.map((h) => address(h.path)),
        texts,
        texts.map((t) => searchKey(t)),
        src.versionId,
        batchId,
      ],
    );
    await client.query(
      `INSERT INTO section_items (version_id, address, book, chapter, numbering, batch_id)
       SELECT $5, a::extensions.ltree, b, c, n, $6
       FROM unnest($1::text[], $2::int[], $3::int[], $4::text[]) AS t(a, b, c, n)`,
      [
        items.map((h) => address(h.path)),
        items.map((h) => h.book),
        items.map((h) => h.chapter),
        items.map((h) => h.numbering),
        src.versionId,
        batchId,
      ],
    );

    // Books, then chapters in reading order; unnumbered narration stays with its chapter.
    const unnumbered = new Map<string, string[]>();
    for (const item of data.unnumbered) {
      const key = `${item.book}.${item.chapter}`;
      unnumbered.set(key, [...(unnumbered.get(key) ?? []), ...item.paragraphs]);
    }
    const sections = [
      ...data.books.map((b) => ({ kind: "book", book: b.number, chapter: null, title: b.title, intro: "", extra: "" })),
      ...data.chapters.map((c) => ({
        kind: "chapter",
        book: c.book,
        chapter: c.index,
        title: c.title,
        intro: content(c.intro),
        extra: content(unnumbered.get(`${c.book}.${c.index}`) ?? []),
      })),
    ].sort((x, y) => x.book - y.book || (x.chapter ?? 0) - (y.chapter ?? 0));
    await client.query(
      `INSERT INTO work_sections (version_id, kind, book, chapter, ordinal, title, intro, unnumbered, batch_id)
       SELECT $7, k, b, c, o, t, i, u, $8
       FROM unnest($1::text[], $2::int[], $3::int[], $4::text[], $5::text[], $6::text[])
         WITH ORDINALITY AS s(k, b, c, t, i, u, o)`,
      [
        sections.map((s) => s.kind),
        sections.map((s) => s.book),
        sections.map((s) => s.chapter),
        sections.map((s) => s.title),
        sections.map((s) => s.intro),
        sections.map((s) => s.extra),
        src.versionId,
        batchId,
      ],
    );
    if (data.commentary) {
      await client.query(
        `INSERT INTO commentary_ayahs (comment, ayah, batch_id)
         SELECT c::extensions.ltree, a::extensions.ltree, $3 FROM unnest($1::text[], $2::text[]) AS t(c, a)`,
        [
          data.commentary.flatMap((c) => c.ayahs.map(() => address(c.path))),
          data.commentary.flatMap((c) => c.ayahs),
          batchId,
        ],
      );
    }
    await client.query("UPDATE text_versions SET status = 'published' WHERE id = $1", [src.versionId]);
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:openiti')`,
      [
        src.key,
        json({ batchId, version: src.versionId, texts: items.length, missing: data.missing }),
        `Загрузка: ${src.work.titles.ru} (OpenITI)`,
      ],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${items.length} texts; ${data.missing} numbers missing).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// The Sira of Ibn Hisham (ed. al-Saqqa, al-Abyari, al-Shalabi, Cairo 1955),
// cited by volume and page of that edition (docs/ADDRESSES.md). Not a hadith
// collection: no authority level until a specialist sets one (docs/PLAN.md).
const IBN_HISHAM: HadithSource = {
  file: "0213IbnHisham.SiraNabawiyya.Shamela0023833-ara1.completed",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  key: "openiti:0213IbnHisham.SiraNabawiyya.Shamela0023833-ara1:2cfdc8c",
  sourceId: "openiti.ibn-hisham-shamela0023833",
  sourceTitle: "OpenITI · 0213IbnHisham.SiraNabawiyya.Shamela0023833-ara1",
  sourceVersion: "OpenITI/0225AH 2cfdc8c (2026-03-23)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0213IbnHisham.SiraNabawiyya.Shamela0023833-ara1 — al-Sira al-Nabawiyya of Ibn Hisham, ed. Mustafa al-Saqqa, Ibrahim al-Abyari, Abd al-Hafiz al-Shalabi, 2nd ed., Mustafa al-Babi al-Halabi, Cairo, 1955 (2 vols), with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ibn_hisham",
    category: "sira",
    canon: "sunni",
    titles: { ar: "السيرة النبوية لابن هشام", ru: "Сира Ибн Хишама", "ru-short": "Ибн Хишам" },
    authoritySunni: null,
  },
  versionId: "ibn_hisham.ar.saqqa",
  versionTitle: "Арабский текст: изд. Мустафы ас-Сакка, Ибрахима аль-Абьяри и Абд аль-Хафиза аш-Шальби (Мустафа аль-Баби аль-Халяби, Каир, 2-е изд., 1955), страницы издания (OpenITI)",
  minItems: 3000,
  retrievedAt: "2026-10-24",
};

// The Tafsir of Ibn Kathir (ed. Sami Salama, Dar Tayba, 1999), a separate
// work commenting on ayahs: a comment is addressed by its surah and first
// ayah (docs/ADDRESSES.md). No authority level until a specialist sets one.
const IBN_KATHIR: HadithSource = {
  file: "0774IbnKathir.TafsirQuran.Shamela0008473-ara1.mARkdown",
  layout: "tafsir",
  key: "openiti:0774IbnKathir.TafsirQuran.Shamela0008473-ara1:61b0c78",
  sourceId: "openiti.ibn-kathir-shamela0008473",
  sourceTitle: "OpenITI · 0774IbnKathir.TafsirQuran.Shamela0008473-ara1",
  sourceVersion: "OpenITI/0775AH 61b0c78 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0775AH",
  notice: `${OPENITI_CITATION}. Text: 0774IbnKathir.TafsirQuran.Shamela0008473-ara1 — Tafsir al-Qur'an al-'Azim of Ibn Kathir, ed. Sami ibn Muhammad Salama, 2nd ed., Dar Tayba, Riyadh, 1999 (8 vols). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "tafsir_ibn_kathir",
    category: "tafsir",
    canon: "sunni",
    titles: { ar: "تفسير القرآن العظيم", ru: "Тафсир Ибн Касира", "ru-short": "Ибн Касир" },
    authoritySunni: null,
  },
  versionId: "tafsir_ibn_kathir.ar.salama",
  versionTitle: "Арабский текст: изд. Сами ибн Мухаммада Салямы («Дар Тайба», Эр-Рияд, 2-е изд., 1999), деление по аятам (OpenITI)",
  minItems: 2000,
  retrievedAt: "2026-10-25",
};

// Books on the history of the Quran's text (docs/PLAN.md, «История текста
// Корана»). Kitab al-Masahif and Fada'il al-Qur'an are reports with chains,
// cited by the edition's report number like a hadith collection; the JK
// exports are rewritten into the annotated layout first (openiti-jk.ts).
// Kitab al-Sab'a and Ansab al-ashraf are cited by volume and page, like the
// Sira (decision of the author, 25.10.2026). No authority levels until a
// specialist sets them.
const MASAHIF: HadithSource = {
  file: "0316IbnAbiDawudSijistani.Masahif.JK009180-ara1",
  layout: "running",
  transform: masahifToAnnotated,
  key: "openiti:0316IbnAbiDawudSijistani.Masahif.JK009180-ara1:089e665",
  sourceId: "openiti.masahif-jk009180",
  sourceTitle: "OpenITI · 0316IbnAbiDawudSijistani.Masahif.JK009180-ara1",
  sourceVersion: "OpenITI/0325AH 089e665 (2025-12-01)",
  sourceUrl: "https://github.com/OpenITI/0325AH",
  notice: `${OPENITI_CITATION}. Text: 0316IbnAbiDawudSijistani.Masahif.JK009180-ara1 — Kitab al-Masahif of Abu Bakr ibn Abi Dawud al-Sijistani, ed. Muhammad ibn Abduh, al-Faruq al-Haditha, Cairo, 1st ed., 2002, with the edition's report numbers. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "masahif_ibn_abi_dawud",
    canon: "sunni",
    titles: { ar: "كتاب المصاحف", ru: "Ибн Абу Дауд, «Китаб аль-масахиф»", "ru-short": "Масахиф" },
    authoritySunni: null,
  },
  versionId: "masahif_ibn_abi_dawud.ar.abduh",
  versionTitle: "Арабский текст: изд. Мухаммада ибн Абдо («аль-Фарук аль-Хадиса», Каир, 1-е изд., 2002), нумерация издания (OpenITI)",
  minItems: 800,
  retrievedAt: "2026-10-25",
};

const FADAIL_ABU_UBAYD: HadithSource = {
  file: "0224QasimIbnSallam.FadailQuran.JK011565-ara1",
  layout: "running",
  transform: fadailToAnnotated,
  key: "openiti:0224QasimIbnSallam.FadailQuran.JK011565-ara1:2cfdc8c",
  sourceId: "openiti.fadail-abu-ubayd-jk011565",
  sourceTitle: "OpenITI · 0224QasimIbnSallam.FadailQuran.JK011565-ara1",
  sourceVersion: "OpenITI/0225AH 2cfdc8c (2026-03-23)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0224QasimIbnSallam.FadailQuran.JK011565-ara1 — Fada'il al-Qur'an of Abu 'Ubayd al-Qasim ibn Sallam, export of the al-Jami' al-Kabir library (the edition is not named in the file), with its report numbers; the editor's footnotes are left out. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "fadail_abu_ubayd",
    canon: "sunni",
    titles: { ar: "فضائل القرآن", ru: "Абу Убайд, «Фадаиль аль-Куран»", "ru-short": "Абу Убайд" },
    authoritySunni: null,
  },
  versionId: "fadail_abu_ubayd.ar.jk",
  versionTitle: "Арабский текст: выгрузка библиотеки «аль-Джами аль-Кабир» (издание в файле не указано), нумерация выгрузки (OpenITI)",
  minItems: 750,
  retrievedAt: "2026-10-25",
};

const SABAA_IBN_MUJAHID: HadithSource = {
  file: "0324IbnMujahid.SabcaFiQiraat.JK000912-ara1",
  layout: "pages",
  pages: { jk: true, gaps: true },
  key: "openiti:0324IbnMujahid.SabcaFiQiraat.JK000912-ara1:089e665",
  sourceId: "openiti.sabaa-jk000912",
  sourceTitle: "OpenITI · 0324IbnMujahid.SabcaFiQiraat.JK000912-ara1",
  sourceVersion: "OpenITI/0325AH 089e665 (2025-12-01)",
  sourceUrl: "https://github.com/OpenITI/0325AH",
  notice: `${OPENITI_CITATION}. Text: 0324IbnMujahid.SabcaFiQiraat.JK000912-ara1 — Kitab al-Sab'a fi al-qira'at of Ibn Mujahid, ed. Shawqi Dayf, Dar al-Ma'arif, Cairo, 2nd ed., 1400 AH, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "sabaa_ibn_mujahid",
    category: "qiraat",
    canon: "sunni",
    titles: { ar: "كتاب السبعة في القراءات", ru: "Ибн Муджахид, «Китаб ас-саба»", "ru-short": "Ибн Муджахид" },
    authoritySunni: null,
  },
  versionId: "sabaa_ibn_mujahid.ar.dayf",
  versionTitle: "Арабский текст: изд. Шауки Дайфа («Дар аль-Маариф», Каир, 2-е изд., 1400 г. х.), страницы издания (OpenITI)",
  minItems: 600,
  retrievedAt: "2026-10-25",
};

const ANSAB_BALADHURI: HadithSource = {
  file: "0279Baladhuri.AnsabAshraf.Shamela0009773-ara1.mARkdown",
  layout: "pages",
  pages: { loose: true, gaps: true },
  key: "openiti:0279Baladhuri.AnsabAshraf.Shamela0009773-ara1:01a1544",
  sourceId: "openiti.ansab-shamela0009773",
  sourceTitle: "OpenITI · 0279Baladhuri.AnsabAshraf.Shamela0009773-ara1",
  sourceVersion: "OpenITI/0300AH 01a1544 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0300AH",
  notice: `${OPENITI_CITATION}. Text: 0279Baladhuri.AnsabAshraf.Shamela0009773-ara1 — Jumal min Ansab al-ashraf of al-Baladhuri, ed. Suhayl Zakkar and Riyad al-Zirikli, Dar al-Fikr, Beirut, 1996 (13 vols); by the OpenITI note, vols. 1-5 follow the Mu'assasat al-A'lami edition and vols. 6-13 the Dar al-Fikr edition (vol. 6 from p. 255). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ansab_baladhuri",
    category: "history",
    canon: "sunni",
    titles: { ar: "جمل من أنساب الأشراف", ru: "аль-Балазури, «Ансаб аль-ашраф»", "ru-short": "Ансаб" },
    authoritySunni: null,
  },
  versionId: "ansab_baladhuri.ar.zakkar",
  versionTitle: "Арабский текст: т. 1–5 — изд. «Муассасат аль-Аълями», т. 6–13 — изд. Сухайля Заккара и Рияда аз-Зирикли («Дар аль-Фикр», Бейрут, 1996), страницы изданий (OpenITI)",
  minItems: 5500,
  retrievedAt: "2026-10-25",
};

// Early books with the dates and places of the Prophet's life (docs/PLAN.md,
// «Жизнеописание пророка»): the Maghazi of al-Waqidi, the History of Khalifa
// ibn Khayyat and the History of al-Tabari, cited by volume and page like the
// Sira (decision of the author, 25.10.2026). No authority levels until a
// specialist sets them.
const MAGHAZI_WAQIDI: HadithSource = {
  file: "0207Waqidi.Maghazi.Shamela0023680-ara1.mARkdown",
  layout: "pages",
  key: "openiti:0207Waqidi.Maghazi.Shamela0023680-ara1:2cfdc8c",
  sourceId: "openiti.waqidi-maghazi-shamela0023680",
  sourceTitle: "OpenITI · 0207Waqidi.Maghazi.Shamela0023680-ara1",
  sourceVersion: "OpenITI/0225AH 2cfdc8c (2026-03-23)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0207Waqidi.Maghazi.Shamela0023680-ara1 — Kitab al-Maghazi of al-Waqidi, ed. Marsden Jones, Dar al-A'lami, Beirut, 3rd ed., 1989 (3 vols), with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "maghazi_waqidi",
    category: "sira",
    canon: "sunni",
    titles: { ar: "المغازي", ru: "аль-Вакиди, «аль-Магази»", "ru-short": "Вакиди" },
    authoritySunni: null,
  },
  versionId: "maghazi_waqidi.ar.jones",
  versionTitle: "Арабский текст: изд. Марсдена Джонса («Дар аль-Аълями», Бейрут, 3-е изд., 1989), страницы издания (OpenITI)",
  minItems: 1200,
  retrievedAt: "2026-10-25",
};

const TARIKH_KHALIFA: HadithSource = {
  file: "0240IbnKhayyatCusfuri.Tarikh.JK000412-ara1.completed",
  layout: "pages",
  pages: { gaps: true },
  key: "openiti:0240IbnKhayyatCusfuri.Tarikh.JK000412-ara1:0cc00c0",
  sourceId: "openiti.khalifa-tarikh-jk000412",
  sourceTitle: "OpenITI · 0240IbnKhayyatCusfuri.Tarikh.JK000412-ara1",
  sourceVersion: "OpenITI/0250AH 0cc00c0 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0250AH",
  notice: `${OPENITI_CITATION}. Text: 0240IbnKhayyatCusfuri.Tarikh.JK000412-ara1 — Tarikh of Khalifa ibn Khayyat, ed. Akram Diya' al-'Umari, Dar al-Qalam and Mu'assasat al-Risala, Damascus and Beirut, 2nd ed., 1397 AH, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "tarikh_khalifa",
    category: "history",
    canon: "sunni",
    titles: { ar: "تاريخ خليفة بن خياط", ru: "Халифа ибн Хаййат, «Тарих»", "ru-short": "Халифа" },
    authoritySunni: null,
  },
  versionId: "tarikh_khalifa.ar.umari",
  versionTitle: "Арабский текст: изд. Акрама Дыя аль-Умари («Дар аль-Калам» и «Муассасат ар-Рисаля», Дамаск — Бейрут, 2-е изд., 1397 г. х.), страницы издания (OpenITI)",
  minItems: 1200,
  retrievedAt: "2026-10-25",
};

const TARIKH_TABARI: HadithSource = {
  file: "0310Tabari.Tarikh.Shamela0009783BK1-ara1.mARkdown",
  layout: "pages",
  pages: { loose: true, gaps: true, repair: true },
  key: "openiti:0310Tabari.Tarikh.Shamela0009783BK1-ara1:089e665",
  sourceId: "openiti.tabari-tarikh-shamela0009783",
  sourceTitle: "OpenITI · 0310Tabari.Tarikh.Shamela0009783BK1-ara1",
  sourceVersion: "OpenITI/0325AH 089e665 (2025-12-01)",
  sourceUrl: "https://github.com/OpenITI/0325AH",
  notice: `${OPENITI_CITATION}. Text: 0310Tabari.Tarikh.Shamela0009783BK1-ara1 — Tarikh al-rusul wa-l-muluk of al-Tabari, Dar al-Turath, Beirut, 2nd ed., 1387 AH (vols. 1-10), whose pages, by the OpenITI note, match the Cairo edition of Dar al-Ma'arif; slips in the page markers of the export are read as the pages they mean (data/sources/openiti/README.md). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "tarikh_tabari",
    category: "history",
    canon: "sunni",
    titles: { ar: "تاريخ الرسل والملوك", ru: "ат-Табари, «Тарих ар-русуль ва-ль-мулюк»", "ru-short": "Табари" },
    authoritySunni: null,
  },
  versionId: "tarikh_tabari.ar.turath",
  versionTitle: "Арабский текст: изд. «Дар ат-Турас» (Бейрут, 2-е изд., 1387 г. х.), т. 1–10; страницы, по примечанию OpenITI, совпадают с каирским изд. «Дар аль-Маариф» (OpenITI)",
  minItems: 7500,
  retrievedAt: "2026-10-25",
};

// Ibn al-Kalbi on the deities of pre-Islamic Arabia. Not a book of either
// canon: the work is shared evidence for origins, so its canon is "common".
const ASNAM: HadithSource = {
  file: "0204IbnKalbi.Asnam.Shamela0006513-ara1",
  layout: "pages",
  key: "openiti:0204IbnKalbi.Asnam.Shamela0006513-ara1:2cfdc8c",
  sourceId: "openiti.asnam-shamela0006513",
  sourceTitle: "OpenITI · 0204IbnKalbi.Asnam.Shamela0006513-ara1",
  sourceVersion: "OpenITI/0225AH 2cfdc8c (2026-11-16)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0204IbnKalbi.Asnam.Shamela0006513-ara1 — Kitab al-Asnam of Hisham ibn al-Kalbi, edited by Ahmad Zaki Pasha, Dar al-Kutub al-Misriyya, Cairo, 4th ed., 2000; the export begins at page 5 (the title pages are not in the file) and pages 5–64 follow without gaps. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "asnam",
    category: "history",
    canon: "common",
    titles: { ar: "كتاب الأصنام", ru: "Ибн аль-Кальби, «Китаб аль-Аснам»", "ru-short": "Аснам" },
    authoritySunni: null,
  },
  versionId: "asnam.ar.zaki",
  versionTitle: "Арабский текст: изд. Ахмада Заки-паши («Дар аль-Кутуб аль-Мисрийя», Каир, 4-е изд., 2000 г.), страницы издания (OpenITI)",
  minItems: 50,
  retrievedAt: "2026-11-16",
};


// Books of «Ислам и наука» (docs/PLAN.md, 31.10.2026): lives and works of the
// scholars (Ibn Abi Usaybi'a, al-Qifti, al-Tusi on Ibn Sina), the theologians'
// views of the philosophers (al-Ghazali, Ibn al-Qayyim) and the classical
// dispute over sciences in the Quran (al-Ghazali, al-Suyuti, al-Shatibi), cited
// by volume and page like the Sira. No authority levels until a specialist sets them.
const UYUN_ANBA: HadithSource = {
  file: "0668IbnAbiUsaybica.CuyunAnba.Shamela0006687-ara1.completed",
  layout: "pages",
  pages: { loose: true, gaps: true, repair: true },
  key: "openiti:0668IbnAbiUsaybica.CuyunAnba.Shamela0006687-ara1:4b1d288",
  sourceId: "openiti.uyun-anba-shamela0006687",
  sourceTitle: "OpenITI · 0668IbnAbiUsaybica.CuyunAnba.Shamela0006687-ara1",
  sourceVersion: "OpenITI/0675AH 4b1d288 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0675AH",
  notice: `${OPENITI_CITATION}. Text: 0668IbnAbiUsaybica.CuyunAnba.Shamela0006687-ara1 — 'Uyun al-anba' fi tabaqat al-atibba' of Ibn Abi Usaybi'a, ed. Nizar Rida, Dar Maktabat al-Hayat, Beirut, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "uyun_anba",
    category: "sciences",
    canon: "sunni",
    titles: { ar: "عيون الأنباء في طبقات الأطباء", ru: "Ибн Аби Усайбиа, «Уюн аль-анба фи табакат аль-атибба»", "ru-short": "Усайбиа" },
    authoritySunni: null,
  },
  versionId: "uyun_anba.ar.openiti",
  versionTitle: "Арабский текст: изд. Низара Ризы («Дар Мактабат аль-Хайат», Бейрут), страницы издания (OpenITI)",
  minItems: 700,
  retrievedAt: "2026-10-31",
};

const IKHBAR_ULAMA: HadithSource = {
  file: "0646IbnQifti.IkhbarCulama.Shamela0026336-ara1.mARkdown",
  layout: "pages",
  pages: { loose: true },
  key: "openiti:0646IbnQifti.IkhbarCulama.Shamela0026336-ara1:287c0cc",
  sourceId: "openiti.ikhbar-ulama-shamela0026336",
  sourceTitle: "OpenITI · 0646IbnQifti.IkhbarCulama.Shamela0026336-ara1",
  sourceVersion: "OpenITI/0650AH 287c0cc (2026-03-23)",
  sourceUrl: "https://github.com/OpenITI/0650AH",
  notice: `${OPENITI_CITATION}. Text: 0646IbnQifti.IkhbarCulama.Shamela0026336-ara1 — Ikhbar al-'ulama' bi-akhbar al-hukama' of al-Qifti, ed. Ibrahim Shams al-Din, Dar al-Kutub al-'Ilmiyya, Beirut, 1st ed., 2005, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ikhbar_ulama",
    category: "sciences",
    canon: "sunni",
    titles: { ar: "أخبار العلماء بأخيار الحكماء", ru: "аль-Кифти, «Ихбар аль-уляма би-ахбар аль-хукама»", "ru-short": "Кифти" },
    authoritySunni: null,
  },
  versionId: "ikhbar_ulama.ar.openiti",
  versionTitle: "Арабский текст: изд. Ибрахима Шамс ад-Дина («Дар аль-Кутуб аль-Ильмийя», Бейрут, 1-е изд., 2005), страницы издания (OpenITI)",
  minItems: 300,
  retrievedAt: "2026-10-31",
};

const SHARH_ISHARAT: HadithSource = {
  file: "0672NasirDinTusi.TafsirIsharat.Shamela0006534BK2-ara1.mARkdown",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0672NasirDinTusi.TafsirIsharat.Shamela0006534BK2-ara1:4b1d288",
  sourceId: "openiti.sharh-isharat-tusi-shamela0006534bk2",
  sourceTitle: "OpenITI · 0672NasirDinTusi.TafsirIsharat.Shamela0006534BK2-ara1",
  sourceVersion: "OpenITI/0675AH 4b1d288 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0675AH",
  notice: `${OPENITI_CITATION}. Text: 0672NasirDinTusi.TafsirIsharat.Shamela0006534BK2-ara1 — Commentary of Nasir al-Din al-Tusi on al-Isharat wa-l-tanbihat of Ibn Sina, ed. Sulayman Dunya, Dar al-Ma'arif, Cairo, 3rd ed., with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "sharh_isharat_tusi",
    category: "sciences",
    canon: "shia",
    titles: { ar: "شرح الإشارات والتنبيهات", ru: "Насир ад-Дин ат-Туси, комментарий к «аль-Ишарат ва-т-танбихат» Ибн Сины", "ru-short": "Туси" },
    authoritySunni: null,
  },
  versionId: "sharh_isharat_tusi.ar.openiti",
  versionTitle: "Арабский текст комментария: изд. Сулеймана Дуньи («Дар аль-Маариф», Каир, 3-е изд.), страницы издания (OpenITI; текст Ибн Сины — в другом файле той же выгрузки)",
  minItems: 350,
  retrievedAt: "2026-10-31",
};

const TAHAFUT: HadithSource = {
  file: "0505Ghazali.Tahafut.Shamela0011055-ara1",
  layout: "pages",
  pages: { gaps: true },
  key: "openiti:0505Ghazali.Tahafut.Shamela0011055-ara1:6290621",
  sourceId: "openiti.tahafut-ghazali-shamela0011055",
  sourceTitle: "OpenITI · 0505Ghazali.Tahafut.Shamela0011055-ara1",
  sourceVersion: "OpenITI/0525AH 6290621 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0525AH",
  notice: `${OPENITI_CITATION}. Text: 0505Ghazali.Tahafut.Shamela0011055-ara1 — Tahafut al-falasifa of al-Ghazali, ed. Sulayman Dunya, Dar al-Ma'arif, Cairo, 6th ed., with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "tahafut_ghazali",
    category: "theology",
    canon: "sunni",
    titles: { ar: "تهافت الفلاسفة", ru: "аль-Газали, «Тахафут аль-фалясифа»", "ru-short": "Тахафут" },
    authoritySunni: null,
  },
  versionId: "tahafut_ghazali.ar.openiti",
  versionTitle: "Арабский текст: изд. Сулеймана Дуньи («Дар аль-Маариф», Каир, 6-е изд.), страницы издания (OpenITI)",
  minItems: 600,
  retrievedAt: "2026-10-31",
};

const MUNQIDH: HadithSource = {
  file: "0505Ghazali.Munqidh.Shamela0009246-ara1",
  layout: "pages",
  pages: { gaps: true },
  key: "openiti:0505Ghazali.Munqidh.Shamela0009246-ara1:6290621",
  sourceId: "openiti.munqidh-ghazali-shamela0009246",
  sourceTitle: "OpenITI · 0505Ghazali.Munqidh.Shamela0009246-ara1",
  sourceVersion: "OpenITI/0525AH 6290621 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0525AH",
  notice: `${OPENITI_CITATION}. Text: 0505Ghazali.Munqidh.Shamela0009246-ara1 — al-Munqidh min al-dalal of al-Ghazali, Dar al-Kutub al-Haditha, Egypt, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "munqidh_ghazali",
    category: "theology",
    canon: "sunni",
    titles: { ar: "المنقذ من الضلال", ru: "аль-Газали, «аль-Мункыз мин ад-даляль»", "ru-short": "Мункыз" },
    authoritySunni: null,
  },
  versionId: "munqidh_ghazali.ar.openiti",
  versionTitle: "Арабский текст: изд. «Дар аль-Кутуб аль-Хадиса» (Египет), страницы издания (OpenITI)",
  minItems: 100,
  retrievedAt: "2026-10-31",
};

const JAWAHIR_QURAN: HadithSource = {
  file: "0505Ghazali.JawahirQuran.Shamela0009883-ara1",
  layout: "pages",
  pages: { gaps: true, tail: true },
  key: "openiti:0505Ghazali.JawahirQuran.Shamela0009883-ara1:6290621",
  sourceId: "openiti.jawahir-quran-ghazali-shamela0009883",
  sourceTitle: "OpenITI · 0505Ghazali.JawahirQuran.Shamela0009883-ara1",
  sourceVersion: "OpenITI/0525AH 6290621 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0525AH",
  notice: `${OPENITI_CITATION}. Text: 0505Ghazali.JawahirQuran.Shamela0009883-ara1 — Jawahir al-Quran of al-Ghazali, ed. Muhammad Rashid Rida al-Qabbani, Dar Ihya' al-'Ulum, Beirut, 2nd ed., 1986, with the edition's pages; the text after the last page marker of the export is read as the next page (data/sources/openiti/README.md). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "jawahir_quran_ghazali",
    category: "theology",
    canon: "sunni",
    titles: { ar: "جواهر القرآن", ru: "аль-Газали, «Джавахир аль-Куран»", "ru-short": "Джавахир" },
    authoritySunni: null,
  },
  versionId: "jawahir_quran_ghazali.ar.openiti",
  versionTitle: "Арабский текст: изд. Мухаммада Рашида Ризы аль-Каббани («Дар Ихья аль-Улюм», Бейрут, 2-е изд., 1986), страницы издания (OpenITI)",
  minItems: 250,
  retrievedAt: "2026-10-31",
};

const IGHATHAT_LAHFAN: HadithSource = {
  file: "0751IbnQayyimJawziyya.IghathatLahfan.Shamela0011688-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0751IbnQayyimJawziyya.IghathatLahfan.Shamela0011688-ara1:61b0c78",
  sourceId: "openiti.ighathat-lahfan-shamela0011688",
  sourceTitle: "OpenITI · 0751IbnQayyimJawziyya.IghathatLahfan.Shamela0011688-ara1",
  sourceVersion: "OpenITI/0775AH 61b0c78 (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0775AH",
  notice: `${OPENITI_CITATION}. Text: 0751IbnQayyimJawziyya.IghathatLahfan.Shamela0011688-ara1 — Ighathat al-lahfan min masayid al-shaytan of Ibn Qayyim al-Jawziyya, ed. Muhammad Hamid al-Fiqi, Maktabat al-Ma'arif, Riyadh, 2 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ighathat_lahfan",
    category: "theology",
    canon: "sunni",
    titles: { ar: "إغاثة اللهفان من مصايد الشيطان", ru: "Ибн аль-Каййим, «Игасат аль-ляхфан мин масаид аш-шайтан»", "ru-short": "Игаса" },
    authoritySunni: null,
  },
  versionId: "ighathat_lahfan.ar.openiti",
  versionTitle: "Арабский текст: изд. Мухаммада Хамида аль-Фики («Мактабат аль-Маариф», Эр-Рияд), 2 тома, страницы издания (OpenITI)",
  minItems: 700,
  retrievedAt: "2026-10-31",
};

const MUWAFAQAT: HadithSource = {
  file: "0790IbnMusaGharnatiShatibi.Muwafaqat.Shamela0011435-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0790IbnMusaGharnatiShatibi.Muwafaqat.Shamela0011435-ara1:7b745ec",
  sourceId: "openiti.muwafaqat-shatibi-shamela0011435",
  sourceTitle: "OpenITI · 0790IbnMusaGharnatiShatibi.Muwafaqat.Shamela0011435-ara1",
  sourceVersion: "OpenITI/0800AH 7b745ec (2025-11-28)",
  sourceUrl: "https://github.com/OpenITI/0800AH",
  notice: `${OPENITI_CITATION}. Text: 0790IbnMusaGharnatiShatibi.Muwafaqat.Shamela0011435-ara1 — al-Muwafaqat of al-Shatibi, ed. Abu 'Ubayda Mashhur Al Salman, Dar Ibn 'Affan, 1st ed., 1997, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "muwafaqat_shatibi",
    category: "theology",
    canon: "sunni",
    titles: { ar: "الموافقات", ru: "аш-Шатиби, «аль-Мувафакат»", "ru-short": "Мувафакат" },
    authoritySunni: null,
  },
  versionId: "muwafaqat_shatibi.ar.openiti",
  versionTitle: "Арабский текст: изд. Абу Убайды Машхура Аль Салмана («Дар Ибн Аффан», 1-е изд., 1997), страницы издания (OpenITI)",
  minItems: 3000,
  retrievedAt: "2026-10-31",
};

const ITQAN: HadithSource = {
  file: "0911Suyuti.Itqan.Shamela0011728-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true, startAt: "### | مقدمة المؤلف" },
  key: "openiti:0911Suyuti.Itqan.Shamela0011728-ara1:4f0f456",
  sourceId: "openiti.itqan-suyuti-shamela0011728",
  sourceTitle: "OpenITI · 0911Suyuti.Itqan.Shamela0011728-ara1",
  sourceVersion: "OpenITI/0925AH 4f0f456 (2026-02-04)",
  sourceUrl: "https://github.com/OpenITI/0925AH",
  notice: `${OPENITI_CITATION}. Text: 0911Suyuti.Itqan.Shamela0011728-ara1 — al-Itqan fi 'ulum al-Quran of al-Suyuti, ed. Muhammad Abu l-Fadl Ibrahim, al-Hay'a al-Misriyya al-'Amma li-l-Kitab, Cairo, 1974, 4 vols, with the edition's pages; the export repeats the author's introduction (pp. 15-21), read once (data/sources/openiti/README.md). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "itqan_suyuti",
    category: "theology",
    canon: "sunni",
    titles: { ar: "الإتقان في علوم القرآن", ru: "ас-Суюти, «аль-Иткан фи улюм аль-Куран»", "ru-short": "Иткан" },
    authoritySunni: null,
  },
  versionId: "itqan_suyuti.ar.openiti",
  versionTitle: "Арабский текст: изд. Мухаммада Абу-ль-Фадля Ибрахима («аль-Хайа аль-Мисрийя аль-Амма ли-ль-Китаб», Каир, 1974), 4 тома, страницы издания (OpenITI)",
  minItems: 1400,
  retrievedAt: "2026-10-31",
};

// Books the disputes about hard topics quote most (docs/PLAN.md, 12.11.2026):
// loaded so that every quotation can be checked on the site, with its page.
const IQTIDA_SIRAT: HadithSource = {
  file: "0728IbnTaymiyya.IqtidaSirat.Shamela0011620-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0728IbnTaymiyya.IqtidaSirat.Shamela0011620-ara1:7c9c84d",
  sourceId: "openiti.iqtida-sirat-shamela0011620",
  sourceTitle: "OpenITI · 0728IbnTaymiyya.IqtidaSirat.Shamela0011620-ara1",
  sourceVersion: "OpenITI/0750AH 7c9c84d (2026-11-12)",
  sourceUrl: "https://github.com/OpenITI/0750AH",
  notice: `${OPENITI_CITATION}. Text: 0728IbnTaymiyya.IqtidaSirat.Shamela0011620-ara1 — Iqtida' al-sirat al-mustaqim li-mukhalafat ashab al-jahim of Ibn Taymiyya, ed. Nasir 'Abd al-Karim al-'Aql, Dar 'Alam al-Kutub, Beirut, 7th ed., 1419/1999, 2 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "iqtida_sirat",
    category: "theology",
    canon: "sunni",
    titles: { ar: "اقتضاء الصراط المستقيم لمخالفة أصحاب الجحيم", ru: "Ибн Таймия, «Иктида ас-сират аль-мустаким»", "ru-short": "Иктида" },
    authoritySunni: null,
  },
  versionId: "iqtida_sirat.ar.openiti",
  versionTitle: "Арабский текст: изд. Насира Абд аль-Карима аль-Акля («Дар Алям аль-Кутуб», Бейрут, 7-е изд., 1419/1999), 2 тома, страницы издания (OpenITI)",
  minItems: 900,
  retrievedAt: "2026-11-12",
};

const AHKAM_DHIMMA: HadithSource = {
  file: "0751IbnQayyimJawziyya.AhkamAhlDhimma.Shamela0021747-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0751IbnQayyimJawziyya.AhkamAhlDhimma.Shamela0021747-ara1:61b0c78",
  sourceId: "openiti.ahkam-ahl-dhimma-shamela0021747",
  sourceTitle: "OpenITI · 0751IbnQayyimJawziyya.AhkamAhlDhimma.Shamela0021747-ara1",
  sourceVersion: "OpenITI/0775AH 61b0c78 (2026-11-12)",
  sourceUrl: "https://github.com/OpenITI/0775AH",
  notice: `${OPENITI_CITATION}. Text: 0751IbnQayyimJawziyya.AhkamAhlDhimma.Shamela0021747-ara1 — Ahkam ahl al-dhimma of Ibn Qayyim al-Jawziyya, ed. Yusuf ibn Ahmad al-Bakri and Shakir ibn Tawfiq al-'Aruri, Ramadi li-l-Nashr, Dammam, 1st ed., 1418/1997, 3 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ahkam_dhimma",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "أحكام أهل الذمة", ru: "Ибн аль-Каййим, «Ахкам ахль аз-зимма»", "ru-short": "Ахкам" },
    authoritySunni: null,
  },
  versionId: "ahkam_dhimma.ar.openiti",
  versionTitle: "Арабский текст: изд. Юсуфа аль-Бакри и Шакира аль-Арури («Рамади ли-н-Нашр», Даммам, 1-е изд., 1418/1997), 3 тома, страницы издания (OpenITI)",
  minItems: 1200,
  retrievedAt: "2026-11-12",
};

const UMM_SHAFII: HadithSource = {
  file: "0204Shafici.Umm.Shamela0001655-ara1",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true, repair: true },
  key: "openiti:0204Shafici.Umm.Shamela0001655-ara1:2cfdc8c",
  sourceId: "openiti.umm-shafii-shamela0001655",
  sourceTitle: "OpenITI · 0204Shafici.Umm.Shamela0001655-ara1",
  sourceVersion: "OpenITI/0225AH 2cfdc8c (2026-11-13)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0204Shafici.Umm.Shamela0001655-ara1 — Kitab al-Umm of al-Shafi'i, Dar al-Ma'rifa, Beirut, 8 vols (no edition number), with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "umm_shafii",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "الأم", ru: "аш-Шафии, «Китаб аль-Умм»", "ru-short": "Умм" },
    authoritySunni: null,
  },
  versionId: "umm_shafii.ar.openiti",
  versionTitle: "Арабский текст: изд. «Дар аль-Ма‘рифа» (Бейрут), 8 томов, страницы издания (OpenITI)",
  minItems: 2000,
  retrievedAt: "2026-11-13",
};

const HIDAYA_MARGHINANI: HadithSource = {
  file: "0593BurhanDinFarghaniMarghinani.HidayaFiSharhBidaya.Shamela0011820-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0593BurhanDinFarghaniMarghinani.HidayaFiSharhBidaya.Shamela0011820-ara1:ea4bdc6",
  sourceId: "openiti.hidaya-marghinani-shamela0011820",
  sourceTitle: "OpenITI · 0593BurhanDinFarghaniMarghinani.HidayaFiSharhBidaya.Shamela0011820-ara1",
  sourceVersion: "OpenITI/0600AH ea4bdc6 (2026-11-13)",
  sourceUrl: "https://github.com/OpenITI/0600AH",
  notice: `${OPENITI_CITATION}. Text: 0593BurhanDinFarghaniMarghinani.HidayaFiSharhBidaya.Shamela0011820-ara1 — al-Hidaya fi sharh Bidayat al-mubtadi of al-Marghinani, ed. Talal Yusuf, Dar Ihya' al-Turath al-'Arabi, Beirut, 4 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "hidaya",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "الهداية في شرح بداية المبتدي", ru: "аль-Маргинани, «аль-Хидая»", "ru-short": "Хидая" },
    authoritySunni: null,
  },
  versionId: "hidaya.ar.openiti",
  versionTitle: "Арабский текст: изд. Талаля Юсуфа («Дар ихья ат-турас аль-араби», Бейрут), 4 тома, страницы издания (OpenITI)",
  minItems: 900,
  retrievedAt: "2026-11-13",
};

const KHARAJ_ABU_YUSUF: HadithSource = {
  file: "0182AbuYusufYacqub.Kharaj.Shamela0026333-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0182AbuYusufYacqub.Kharaj.Shamela0026333-ara1:599f22f",
  sourceId: "openiti.kharaj-abu-yusuf-shamela0026333",
  sourceTitle: "OpenITI · 0182AbuYusufYacqub.Kharaj.Shamela0026333-ara1",
  sourceVersion: "OpenITI/0200AH 599f22f (2026-11-13)",
  sourceUrl: "https://github.com/OpenITI/0200AH",
  notice: `${OPENITI_CITATION}. Text: 0182AbuYusufYacqub.Kharaj.Shamela0026333-ara1 — Kitab al-Kharaj of Abu Yusuf, ed. Taha 'Abd al-Ra'uf Sa'd and Sa'd Hasan Muhammad, al-Maktaba al-Azhariyya li-l-Turath, Cairo, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "kharaj_abu_yusuf",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "الخراج", ru: "Абу Юсуф, «Китаб аль-Харадж»", "ru-short": "Харадж" },
    authoritySunni: null,
  },
  versionId: "kharaj_abu_yusuf.ar.openiti",
  versionTitle: "Арабский текст: изд. Таха Абд ар-Рауфа Саада и Саада Хасана Мухаммада («аль-Мактаба аль-Азхария ли-т-турас», Каир), страницы издания (OpenITI)",
  minItems: 200,
  retrievedAt: "2026-11-13",
};

const IKHTILAF_AIMMA: HadithSource = {
  file: "0560WazirIbnHubayraShaybani.IkhtilafAimma.Shamela0006228-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0560WazirIbnHubayraShaybani.IkhtilafAimma.Shamela0006228-ara1:298735a",
  sourceId: "openiti.ikhtilaf-aimma-shamela0006228",
  sourceTitle: "OpenITI · 0560WazirIbnHubayraShaybani.IkhtilafAimma.Shamela0006228-ara1",
  sourceVersion: "OpenITI/0575AH 298735a (2026-11-13)",
  sourceUrl: "https://github.com/OpenITI/0575AH",
  notice: `${OPENITI_CITATION}. Text: 0560WazirIbnHubayraShaybani.IkhtilafAimma.Shamela0006228-ara1 — Ikhtilaf al-a'imma al-'ulama' of Ibn Hubayra, ed. al-Sayyid Yusuf Ahmad, Dar al-Kutub al-'Ilmiyya, Beirut, 1st ed. 1423/2002, 2 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "ikhtilaf_aimma",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "اختلاف الأئمة العلماء", ru: "Ибн Хубайра, «Ихтиляф аль-аимма аль-уляма»", "ru-short": "Ихтиляф" },
    authoritySunni: null,
  },
  versionId: "ikhtilaf_aimma.ar.openiti",
  versionTitle: "Арабский текст: изд. ас-Саййида Юсуфа Ахмада («Дар аль-кутуб аль-ильмия», Бейрут, 1423/2002), 2 тома, страницы издания (OpenITI)",
  minItems: 900,
  retrievedAt: "2026-11-13",
};

const BIDAYAT_MUJTAHID: HadithSource = {
  file: "0595IbnRushdHafid.BidayatMujtahid.Shamela0021739-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0595IbnRushdHafid.BidayatMujtahid.Shamela0021739-ara1:ea4bdc6",
  sourceId: "openiti.bidayat-mujtahid-shamela0021739",
  sourceTitle: "OpenITI · 0595IbnRushdHafid.BidayatMujtahid.Shamela0021739-ara1",
  sourceVersion: "OpenITI/0600AH ea4bdc6 (2026-11-13)",
  sourceUrl: "https://github.com/OpenITI/0600AH",
  notice: `${OPENITI_CITATION}. Text: 0595IbnRushdHafid.BidayatMujtahid.Shamela0021739-ara1 — Bidayat al-mujtahid wa-nihayat al-muqtasid of Ibn Rushd, Dar al-Hadith, Cairo, 1425/2004, 4 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "bidayat_mujtahid",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "بداية المجتهد ونهاية المقتصد", ru: "Ибн Рушд, «Бидаят аль-муджтахид»", "ru-short": "Бидая" },
    authoritySunni: null,
  },
  versionId: "bidayat_mujtahid.ar.openiti",
  versionTitle: "Арабский текст: изд. «Дар аль-хадис» (Каир, 1425/2004), 4 тома, страницы издания (OpenITI)",
  minItems: 1100,
  retrievedAt: "2026-11-13",
};

// The Musannaf is cited by the numbers printed in al-A'zami's edition. The
// export's page markers are mostly the placeholder PageV00P000, so a page
// address would merge unmarked pages. Numbers that the file skips stay missing.
const MUSANNAF: HadithSource = {
  file: "0211CabdRazzaqSancani.Musannaf.Shamela0013174-ara1.inProgress",
  layout: "numbered",
  key: "openiti:0211CabdRazzaqSancani.Musannaf.Shamela0013174-ara1:5556c9e",
  sourceId: "openiti.musannaf-shamela0013174",
  sourceTitle: "OpenITI · 0211CabdRazzaqSancani.Musannaf.Shamela0013174-ara1.inProgress",
  sourceVersion: "OpenITI/0225AH 5556c9e (2026-11-16)",
  sourceUrl: "https://github.com/OpenITI/0225AH",
  notice: `${OPENITI_CITATION}. Text: 0211CabdRazzaqSancani.Musannaf.Shamela0013174-ara1.inProgress — al-Musannaf of Abd al-Razzaq, ed. Habib al-Rahman al-A'zami, al-Majlis al-Ilmi, India, 2nd ed., 1403 AH, 11 vols. The OpenITI file is marked inProgress. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "musannaf",
    canon: "sunni",
    titles: { ar: "المصنف", ru: "Абд ар-Раззак, «аль-Мусаннаф»", "ru-short": "Мусаннаф" },
    authoritySunni: null,
  },
  versionId: "musannaf.ar.azami",
  versionTitle: "Арабский текст: изд. Хабиб ар-Рахмана аль-Азами (аль-Маджлис аль-ильми, Индия, 2-е изд., 1403 г. х.), номера сообщений издания (OpenITI, файл помечен inProgress)",
  minItems: 19000,
  retrievedAt: "2026-11-16",
};

const MUGHNI: HadithSource = {
  file: "0620IbnQudamaMaqdisi.Mughni.Shamela0008463-ara1",
  layout: "pages",
  pages: { gaps: true, kitab: true },
  key: "openiti:0620IbnQudamaMaqdisi.Mughni.Shamela0008463-ara1:d586b7c",
  sourceId: "openiti.mughni-shamela0008463",
  sourceTitle: "OpenITI · 0620IbnQudamaMaqdisi.Mughni.Shamela0008463-ara1",
  sourceVersion: "OpenITI/0625AH d586b7c (2026-11-16)",
  sourceUrl: "https://github.com/OpenITI/0625AH",
  notice: `${OPENITI_CITATION}. Text: 0620IbnQudamaMaqdisi.Mughni.Shamela0008463-ara1 — al-Mughni of Ibn Qudama, Maktabat al-Qahira, 1388/1968, 10 vols, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "mughni",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "المغني", ru: "Ибн Кудама, «аль-Мугни»", "ru-short": "Мугни" },
    authoritySunni: null,
  },
  versionId: "mughni.ar.qahira",
  versionTitle: "Арабский текст: изд. «Мактабат аль-Кахира» (1388/1968), 10 томов, страницы издания (OpenITI)",
  minItems: 4500,
  retrievedAt: "2026-11-16",
};

const SARIM_MASLUL: HadithSource = {
  file: "0728IbnTaymiyya.SarimMaslul.Shamela0007344-ara1",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0728IbnTaymiyya.SarimMaslul.Shamela0007344-ara1:3a235a2",
  sourceId: "openiti.sarim-maslul-shamela0007344",
  sourceTitle: "OpenITI · 0728IbnTaymiyya.SarimMaslul.Shamela0007344-ara1",
  sourceVersion: "OpenITI/0750AH 3a235a2 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0750AH",
  notice: `${OPENITI_CITATION}. Text: 0728IbnTaymiyya.SarimMaslul.Shamela0007344-ara1 — al-Sarim al-maslul 'ala shatim al-rasul of Ibn Taymiyya, ed. Muhammad Muhyi al-Din 'Abd al-Hamid, al-Haras al-Watani al-Su'udi, Saudi Arabia, 1 vol, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "sarim_maslul",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "الصارم المسلول على شاتم الرسول", ru: "Ибн Таймия, «ас-Сарим аль-маслюль»", "ru-short": "Сарим" },
    authoritySunni: null,
  },
  versionId: "sarim_maslul.ar.openiti",
  versionTitle: "Арабский текст: изд. Мухаммада Мухйи ад-Дина Абд аль-Хамида («аль-Харас аль-Ватани ас-Сауди»), 1 том, страницы издания (OpenITI)",
  minItems: 550,
  retrievedAt: "2026-11-22",
};

const FUTUH_BULDAN: HadithSource = {
  file: "0279Baladhuri.FutuhBuldan.Shamela0012221-ara1.mARkdown",
  layout: "pages",
  pages: { gaps: true, repair: true },
  key: "openiti:0279Baladhuri.FutuhBuldan.Shamela0012221-ara1:01a1544",
  sourceId: "openiti.futuh-buldan-shamela0012221",
  sourceTitle: "OpenITI · 0279Baladhuri.FutuhBuldan.Shamela0012221-ara1",
  sourceVersion: "OpenITI/0300AH 01a1544 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0300AH",
  notice: `${OPENITI_CITATION}. Text: 0279Baladhuri.FutuhBuldan.Shamela0012221-ara1 — Futuh al-buldan of al-Baladhuri, Dar wa-Maktabat al-Hilal, Beirut, 1988, 1 vol, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "futuh_buldan",
    category: "history",
    canon: "sunni",
    titles: { ar: "فتوح البلدان", ru: "аль-Балазури, «Футух аль-Булдан»", "ru-short": "Футух" },
    authoritySunni: null,
  },
  versionId: "futuh_buldan.ar.openiti",
  versionTitle: "Арабский текст: изд. «Дар ва Мактабат аль-Хиляль» (Бейрут, 1988), 1 том, страницы издания (OpenITI)",
  minItems: 480,
  retrievedAt: "2026-11-22",
};

// Books for the leads on al-Hakim's «al-Mustadrak» (docs/topics/hakim-mustadrak-leads.md)
// and for the Shia side of the sira (docs/PLAN.md, 22.11.2026).
const MIZAN_ITIDAL: HadithSource = {
  file: "0748Dhahabi.MizanIctidal.Shamela0001692-ara3",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true, repair: true, tail: true },
  key: "openiti:0748Dhahabi.MizanIctidal.Shamela0001692-ara3:3a235a2",
  sourceId: "openiti.mizan-itidal-shamela0001692",
  sourceTitle: "OpenITI · 0748Dhahabi.MizanIctidal.Shamela0001692-ara3",
  sourceVersion: "OpenITI/0750AH 3a235a2 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0750AH",
  notice: `${OPENITI_CITATION}. Text: 0748Dhahabi.MizanIctidal.Shamela0001692-ara3 — Mizan al-i'tidal fi naqd al-rijal of al-Dhahabi, ed. Ali Muhammad al-Bijawi, Dar al-Ma'rifa, Beirut, 1st ed., 1382/1963, 4 vols, with the edition's pages, without the stray tags of the web page; the editor's note after the last page marker is read as the next page (data/sources/openiti/README.md). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "mizan_itidal",
    category: "history",
    canon: "sunni",
    titles: { ar: "ميزان الاعتدال في نقد الرجال", ru: "ад-Захаби, «Мизан аль-итидаль»", "ru-short": "Мизан" },
    authoritySunni: null,
  },
  versionId: "mizan_itidal.ar.openiti",
  versionTitle: "Арабский текст: изд. Али Мухаммада аль-Биджави («Дар аль-Марифа», Бейрут, 1-е изд., 1382/1963), 4 тома, страницы издания (OpenITI)",
  minItems: 4800,
  retrievedAt: "2026-11-22",
};

const FURUSIYYA: HadithSource = {
  file: "0751IbnQayyimJawziyya.Furusiyya.Shamela0006275-ara1",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true },
  key: "openiti:0751IbnQayyimJawziyya.Furusiyya.Shamela0006275-ara1:61b0c78",
  sourceId: "openiti.furusiyya-shamela0006275",
  sourceTitle: "OpenITI · 0751IbnQayyimJawziyya.Furusiyya.Shamela0006275-ara1",
  sourceVersion: "OpenITI/0775AH 61b0c78 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0775AH",
  notice: `${OPENITI_CITATION}. Text: 0751IbnQayyimJawziyya.Furusiyya.Shamela0006275-ara1 — al-Furusiyya of Ibn Qayyim al-Jawziyya, ed. Mashhur ibn Hasan Al Salman, Dar al-Andalus, Ha'il, 1st ed., 1414/1993, with the edition's pages, without the stray tags of the web page. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "furusiyya",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "الفروسية", ru: "Ибн аль-Каййим, «аль-Фурусийя»", "ru-short": "Фурусийя" },
    authoritySunni: null,
  },
  versionId: "furusiyya.ar.openiti",
  versionTitle: "Арабский текст: изд. Машхура ибн Хасана Аль Салмана («Дар аль-Андалус», Хаиль, 1-е изд., 1414/1993), страницы издания (OpenITI)",
  minItems: 510,
  retrievedAt: "2026-11-22",
};

// Only volume 22 of Ibn Taymiyya's «Majmu' al-fatawa» (the author's decision:
// the whole collection is too large for the base), for the leads on al-Hakim.
// The file is that volume cut from the OpenITI export with its header, byte
// for byte (data/sources/openiti/README.md).
const MAJMU_FATAWA: HadithSource = {
  file: "0728IbnTaymiyya.MajmucFatawa.Shamela0007289-ara1.vol22",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true, repair: true },
  key: "openiti:0728IbnTaymiyya.MajmucFatawa.Shamela0007289-ara1:3a235a2:vol22",
  sourceId: "openiti.majmu-fatawa-shamela0007289",
  sourceTitle: "OpenITI · 0728IbnTaymiyya.MajmucFatawa.Shamela0007289-ara1 (vol. 22)",
  sourceVersion: "OpenITI/0750AH 3a235a2 (2026-11-28)",
  sourceUrl: "https://github.com/OpenITI/0750AH",
  notice: `${OPENITI_CITATION}. Text: 0728IbnTaymiyya.MajmucFatawa.Shamela0007289-ara1, volume 22 only — Majmu' al-fatawa of Ibn Taymiyya, collected by Abd al-Rahman ibn Muhammad ibn Qasim, King Fahd Complex for the Printing of the Holy Quran, Medina, 1416/1995, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "majmu_fatawa",
    category: "fiqh",
    canon: "sunni",
    titles: { ar: "مجموع الفتاوى", ru: "Ибн Таймия, «Маджму аль-фатава»", "ru-short": "Маджму" },
    authoritySunni: null,
  },
  versionId: "majmu_fatawa.ar.openiti",
  versionTitle: "Арабский текст: сборник Абд ар-Рахмана ибн Касима (Комплекс короля Фахда, Медина, 1416/1995), только том 22, страницы издания (OpenITI)",
  minItems: 620,
  retrievedAt: "2026-11-28",
};

// Only the volumes needed for «пророческая медицина» (the author's decision,
// 06.12.2026): volume 4 of Ibn al-Qayyim's «Zad al-ma'ad» (prophetic medicine)
// and volume 1 of Ibn Khaldun's History (the Muqaddima). Each file is that
// volume cut from the OpenITI export with its header, byte for byte
// (data/sources/openiti/README.md).
const ZAD_MAAD: HadithSource = {
  file: "0751IbnQayyimJawziyya.ZadMacad.Shamela0021713-ara1.vol4",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true, repair: true },
  key: "openiti:0751IbnQayyimJawziyya.ZadMacad.Shamela0021713-ara1:61b0c78:vol4",
  sourceId: "openiti.zad-maad-shamela0021713",
  sourceTitle: "OpenITI · 0751IbnQayyimJawziyya.ZadMacad.Shamela0021713-ara1 (vol. 4)",
  sourceVersion: "OpenITI/0775AH 61b0c78 (2026-12-06)",
  sourceUrl: "https://github.com/OpenITI/0775AH",
  notice: `${OPENITI_CITATION}. Text: 0751IbnQayyimJawziyya.ZadMacad.Shamela0021713-ara1, volume 4 only — Zad al-ma'ad fi hady khayr al-'ibad of Ibn Qayyim al-Jawziyya, Mu'assasat al-Risala, Beirut, and Maktabat al-Manar al-Islamiyya, Kuwait, 27th ed., 1415/1994, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "zad_maad",
    category: "sira",
    canon: "sunni",
    titles: { ar: "زاد المعاد في هدي خير العباد", ru: "Ибн аль-Каййим, «Зад аль-маад»", "ru-short": "Зад" },
    authoritySunni: null,
  },
  versionId: "zad_maad.ar.openiti",
  versionTitle: "Арабский текст: изд. «Муассасат ар-Рисаля» и «Мактабат аль-Манар аль-Исламийя» (27-е изд., 1415/1994), только том 4 (пророческая медицина), страницы издания (OpenITI)",
  minItems: 600,
  retrievedAt: "2026-12-06",
};

const MUQADDIMA: HadithSource = {
  file: "0808IbnKhaldun.Tarikh.Shamela0012320-ara1.vol1",
  layout: "pages",
  transform: (text) => stripTags(text).text,
  pages: { gaps: true, repair: true },
  key: "openiti:0808IbnKhaldun.Tarikh.Shamela0012320-ara1:2630748:vol1",
  sourceId: "openiti.tarikh-ibn-khaldun-shamela0012320",
  sourceTitle: "OpenITI · 0808IbnKhaldun.Tarikh.Shamela0012320-ara1 (vol. 1)",
  sourceVersion: "OpenITI/0825AH 2630748 (2026-12-06)",
  sourceUrl: "https://github.com/OpenITI/0825AH",
  notice: `${OPENITI_CITATION}. Text: 0808IbnKhaldun.Tarikh.Shamela0012320-ara1, volume 1 only (the Muqaddima) — Kitab al-'ibar of Ibn Khaldun, ed. Khalil Shahada, Dar al-Fikr, Beirut, with the edition's pages. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "tarikh_ibn_khaldun",
    category: "history",
    canon: "sunni",
    titles: { ar: "ديوان المبتدأ والخبر (المقدمة)", ru: "Ибн Хальдун, «Китаб аль-ибар» (том 1 — «Мукаддима»)", "ru-short": "Ибн Хальдун" },
    authoritySunni: null,
  },
  versionId: "tarikh_ibn_khaldun.ar.openiti",
  versionTitle: "Арабский текст: изд. Халиля Шихады («Дар аль-Фикр», Бейрут), только том 1 («Мукаддима»), страницы издания (OpenITI)",
  minItems: 700,
  retrievedAt: "2026-12-06",
};

// The edition prints al-Dhahabi's remarks from his «Talkhis» after the
// reports; they stay in their reports, under the editor's label (openiti-mustadrak.ts).
const MUSTADRAK: HadithSource = {
  file: "0405HakimNaysaburi.Mustadrak.Shamela0002266-ara1",
  layout: "numbered",
  transform: (text) => mustadrakToNumbered(stripTags(text).text).text,
  key: "openiti:0405HakimNaysaburi.Mustadrak.Shamela0002266-ara1:3a3c829",
  sourceId: "openiti.mustadrak-shamela0002266",
  sourceTitle: "OpenITI · 0405HakimNaysaburi.Mustadrak.Shamela0002266-ara1",
  sourceVersion: "OpenITI/0425AH 3a3c829 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0425AH",
  notice: `${OPENITI_CITATION}. Text: 0405HakimNaysaburi.Mustadrak.Shamela0002266-ara1 — al-Mustadrak 'ala al-Sahihayn of al-Hakim al-Naysaburi, ed. Mustafa Abd al-Qadir Ata, Dar al-Kutub al-'Ilmiyya, Beirut, 1st ed., 1411/1990, 4 vols, with al-Dhahabi's remarks from al-Talkhis as printed in the edition. License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "mustadrak",
    canon: "sunni",
    titles: { ar: "المستدرك على الصحيحين", ru: "аль-Хаким, «аль-Мустадрак» (с пометами ад-Захаби)", "ru-short": "Мустадрак" },
    authoritySunni: null,
  },
  versionId: "mustadrak.ar.ata",
  versionTitle: "Арабский текст: изд. Мустафы Абд аль-Кадира Аты («Дар аль-кутуб аль-ильмийя», Бейрут, 1-е изд., 1411/1990), номера хадисов издания, с пометами ад-Захаби из «Тальхиса» (OpenITI)",
  minItems: 8700,
  retrievedAt: "2026-11-22",
};

// The export opens with the editor's introduction, paged 1–16 on its own,
// and ends with the site's endnotes (links, not the book): both are left out.
const IRSHAD_MUFID: HadithSource = {
  file: "0413ShaykhMufid.Irshad.Shia001294Vols-ara1",
  layout: "pages",
  transform: (text) => {
    const end = text.indexOf("#####ENDNOTES#");
    return stripTags(end < 0 ? text : text.slice(0, end)).text;
  },
  pages: { gaps: true, startAt: "# بسم الله الرحمن الرحيم وبه ثقتي أخبرنا السيد الأجل عميد الرؤساء أبو" },
  key: "openiti:0413ShaykhMufid.Irshad.Shia001294Vols-ara1:3a3c829",
  sourceId: "openiti.irshad-mufid-shia001294",
  sourceTitle: "OpenITI · 0413ShaykhMufid.Irshad.Shia001294Vols-ara1",
  sourceVersion: "OpenITI/0425AH 3a3c829 (2026-11-22)",
  sourceUrl: "https://github.com/OpenITI/0425AH",
  notice: `${OPENITI_CITATION}. Text: 0413ShaykhMufid.Irshad.Shia001294Vols-ara1 — al-Irshad fi ma'rifat hujaj Allah 'ala al-'ibad of al-Shaykh al-Mufid, ed. Mu'assasat Al al-Bayt li-Ihya' al-Turath, Dar al-Mufid, Beirut, 2nd ed., 1414/1993, 2 vols, with the edition's pages; the editor's introduction, the export's endnotes and the links of the web page are left out (data/sources/openiti/README.md). License: ${OPENITI_LICENSE} (https://creativecommons.org/licenses/by-nc-sa/4.0/).`,
  work: {
    id: "irshad_mufid",
    category: "history",
    canon: "shia",
    titles: { ar: "الإرشاد في معرفة حجج الله على العباد", ru: "аш-Шейх аль-Муфид, «аль-Иршад»", "ru-short": "Иршад" },
    authoritySunni: null,
  },
  versionId: "irshad_mufid.ar.openiti",
  versionTitle: "Арабский текст: изд. Муассасат Аль аль-Бейт («Дар аль-Муфид», Бейрут, 2-е изд., 1414/1993), 2 тома, страницы издания (OpenITI)",
  minItems: 720,
  retrievedAt: "2026-11-22",
};

const DISPUTE_BOOKS = [IQTIDA_SIRAT, AHKAM_DHIMMA, UMM_SHAFII, HIDAYA_MARGHINANI, KHARAJ_ABU_YUSUF, IKHTILAF_AIMMA, BIDAYAT_MUJTAHID, MUGHNI, SARIM_MASLUL, FUTUH_BULDAN, MIZAN_ITIDAL, FURUSIYYA, IRSHAD_MUFID, MAJMU_FATAWA, ZAD_MAAD, MUQADDIMA];

const SCIENCE_BOOKS = [UYUN_ANBA, IKHBAR_ULAMA, SHARH_ISHARAT, TAHAFUT, MUNQIDH, JAWAHIR_QURAN, IGHATHAT_LAHFAN, MUWAFAQAT, ITQAN];

// Pairs of hadiths of different collections with shared wording
// (data/sources/links/README.md): a measure shown as such, not a claim.
const SIMILAR_TEXTS = {
  key: "manba:similar-texts:v1",
  file: "similar-texts-v1.tsv",
  method: "similar-texts:v1",
  minPairs: 40_000,
};

async function importSimilarTexts(client: pg.Client) {
  const src = SIMILAR_TEXTS;
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  const pairs = readFileSync(join(DATA_DIR, "links", src.file), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line, i) => {
      const [a, b, share] = line.split("\t");
      if (!/^[a-z_]+(\.\d+)+$/.test(a) || !/^[a-z_]+(\.\d+)+$/.test(b) || !/^(0\.\d\d|1\.00)$/.test(share)) {
        throw new Error(`${src.file}:${i + 1}: not "address, address, share"`);
      }
      if (a.split(".")[0] === b.split(".")[0]) throw new Error(`${src.file}:${i + 1}: both texts in one collection`);
      return { a, b, share };
    });
  if (pairs.length < src.minPairs) throw new Error(`${src.file}: only ${pairs.length} pairs`);
  if (new Set(pairs.map((p) => `${p.a} ${p.b}`)).size !== pairs.length) throw new Error(`${src.file}: repeated pairs`);

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ('manba.similar-texts', 'Похожие тексты в разных сборниках хадисов (автоматическое сравнение)',
               'https://github.com/OpenITI', $1, $2, 'v1', '2026-10-24')
       ON CONFLICT (id) DO NOTHING`,
      [
        OPENITI_LICENSE,
        "Вычислено проектом из текстов OpenITI (CC BY-NC-SA 4.0); распространяется на тех же условиях.",
      ],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary)
       VALUES ($1, 'manba.similar-texts', 'import:links', $2) RETURNING id`,
      [src.key, json({ pairs: pairs.length })],
    );
    const batchId = batch.rows[0].id;
    // Addresses must exist and hold a text: a pair never points nowhere.
    const missing = await client.query(
      `SELECT a FROM unnest($1::text[]) AS a
       WHERE NOT EXISTS (SELECT 1 FROM texts t WHERE t.address = a::extensions.ltree) LIMIT 5`,
      [[...new Set(pairs.flatMap((p) => [p.a, p.b]))]],
    );
    if (missing.rowCount) throw new Error(`${src.file}: no text at ${missing.rows.map((r) => r.a).join(", ")}`);
    await client.query(
      `INSERT INTO hadith_links (a, b, kind, share, method, batch_id)
       SELECT a::extensions.ltree, b::extensions.ltree, 'similar_text', s, $4, $5
       FROM unnest($1::text[], $2::text[], $3::numeric[]) AS t(a, b, s)`,
      [pairs.map((p) => p.a), pairs.map((p) => p.b), pairs.map((p) => p.share), src.method, batchId],
    );
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:links')`,
      [src.key, json({ batchId, pairs: pairs.length }), "Похожие тексты в разных сборниках хадисов (способ 1)"],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${pairs.length} pairs).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Texts of other religions («внешние источники», canon external; docs/PLAN.md
// «Истоки и связи»), prepared by data/sources/external/prepare.py: one TSV
// per version, "address<TAB>text". The original version of a work creates its
// books, chapters and verses; a translation adds its text to those addresses.
type ExternalSource = {
  key: string;
  file: string;
  work: { id: string; category: string; titles: Record<string, string>; levels: { key: string; names: Record<string, string> }[] };
  versionId: string;
  language: string;
  kind: "original" | "translation";
  versionTitle: string;
  translator?: string;
  source: { id: string; title: string; url: string; license: string; notice: string; version: string };
  minTexts: number;
};

const EXTERNAL_BOOKS = JSON.parse(readFileSync(join(DATA_DIR, "..", "..", "web", "src", "shared", "addresses", "external-books.json"), "utf8"));
const RETRIEVED_EXTERNAL = "2026-10-30";
const VERSE_LEVELS = [
  { key: "book", names: { ru: "книга" } },
  { key: "chapter", names: { ru: "глава" } },
  { key: "verse", names: { ru: "стих" } },
];
const TANAKH_WORK = { id: "tanakh", category: "scripture", titles: { ru: "Еврейская Библия (Танах)", he: "תנ״ך" }, levels: VERSE_LEVELS };
const NT_WORK = { id: "nt", category: "scripture", titles: { ru: "Новый Завет", grc: "Ἡ Καινὴ Διαθήκη" }, levels: VERSE_LEVELS };
const MISHNAH_WORK = {
  id: "mishnah",
  category: "rabbinic",
  titles: { ru: "Мишна", he: "משנה" },
  levels: [
    { key: "tractate", names: { ru: "трактат" } },
    { key: "chapter", names: { ru: "глава" } },
    { key: "mishnah", names: { ru: "мишна" } },
  ],
};
const PRE_WORK = {
  id: "pre",
  category: "rabbinic",
  titles: { ru: "Пиркей де-рабби Элиэзер", he: "פרקי דרבי אליעזר" },
  levels: [
    { key: "book", names: { ru: "книга" } },
    { key: "chapter", names: { ru: "глава" } },
    { key: "paragraph", names: { ru: "абзац" } },
  ],
};
const SYNODAL_SOURCE = {
  id: "scrollmapper.rus-synodal",
  title: "Синодальный перевод Библии (1876), scrollmapper/bible_databases, RusSynodal",
  url: "https://github.com/scrollmapper/bible_databases/tree/master/sources/ru/RusSynodal",
  license: "Public Domain",
  notice: "License: Public Domain (sources/ru/RusSynodal/README.md). Нумерация приведена к еврейскому тексту: data/sources/external/README.md.",
  version: "59b18c5 (2026-10-24)",
};
const EXTERNAL_SOURCES: ExternalSource[] = [
  {
    key: "external:tanakh-he:v1",
    file: "tanakh-he.tsv",
    work: TANAKH_WORK,
    versionId: "tanakh.he.wlc",
    language: "he",
    kind: "original",
    versionTitle: "Еврейский текст с огласовками (Ленинградский кодекс, tanach.us)",
    source: {
      id: "sefaria.tanach-nikkud",
      title: "Sefaria Export: Tanach with Nikkud (tanach.us, Westminster Leningrad Codex)",
      url: "https://github.com/Sefaria/Sefaria-Export",
      license: "Public Domain",
      notice: "Sefaria: license «Public Domain», versionSource http://www.tanach.us/Tanach.xml",
      version: "books.json de1d27b (2026-10-02)",
    },
    minTexts: 23_000,
  },
  {
    key: "external:tanakh-ru:v1",
    file: "tanakh-ru.tsv",
    work: TANAKH_WORK,
    versionId: "tanakh.ru.synodal",
    language: "ru",
    kind: "translation",
    versionTitle: "Синодальный перевод (1876)",
    translator: "Синодальный перевод",
    source: SYNODAL_SOURCE,
    minTexts: 22_000,
  },
  {
    key: "external:nt-grc:v1",
    file: "nt-grc.tsv",
    work: NT_WORK,
    versionId: "nt.grc.sblgnt",
    language: "grc",
    kind: "original",
    versionTitle: "SBL Greek New Testament",
    source: {
      id: "sblgnt",
      title: "SBL Greek New Testament (SBLGNT)",
      url: "https://github.com/LogosBible/SBLGNT",
      license: "CC BY 4.0",
      notice: "Copyright 2010 by the Society of Biblical Literature and Logos Bible Software. Licensed under CC BY 4.0.",
      version: "1.2 (2023-07-10)",
    },
    minTexts: 7_900,
  },
  {
    key: "external:nt-ru:v1",
    file: "nt-ru.tsv",
    work: NT_WORK,
    versionId: "nt.ru.synodal",
    language: "ru",
    kind: "translation",
    versionTitle: "Синодальный перевод (1876)",
    translator: "Синодальный перевод",
    source: SYNODAL_SOURCE,
    minTexts: 7_900,
  },
  {
    key: "external:mishnah-he:v1",
    file: "mishnah-he.tsv",
    work: MISHNAH_WORK,
    versionId: "mishnah.he.vilna",
    language: "he",
    kind: "original",
    versionTitle: "Мишна, изд. Ромм, Вильна 1913",
    source: {
      id: "sefaria.mishnah-vilna",
      title: "Sefaria Export: Mishnah, ed. Romm, Vilna 1913",
      url: "https://github.com/Sefaria/Sefaria-Export",
      license: "Public Domain",
      notice: "Sefaria: license «Public Domain», versionSource https://www.nli.org.il/he/books/NNL_ALEPH001741739",
      version: "books.json de1d27b (2026-10-02)",
    },
    minTexts: 4_000,
  },
  {
    key: "external:pre-he:v1",
    file: "pre-he.tsv",
    work: PRE_WORK,
    versionId: "pre.he.sefaria",
    language: "he",
    kind: "original",
    versionTitle: "Пиркей де-рабби Элиэзер, огласованное издание Sefaria",
    source: {
      id: "sefaria.pre-vocalized",
      title: "Sefaria Export: Pirke DeRabbi Eliezer, Sefaria Vocalized Edition",
      url: "https://github.com/Sefaria/Sefaria-Export",
      license: "Public Domain",
      notice: "Sefaria: license «Public Domain», versionSource http://sefaria.org.il",
      version: "books.json de1d27b (2026-10-02)",
    },
    minTexts: 600,
  },
];

async function importExternal(client: pg.Client, src: ExternalSource) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  const work = src.work.id;
  const books: { n: number; ru: string; short?: string; he?: string }[] = EXTERNAL_BOOKS[work];
  const rows = readFileSync(join(DATA_DIR, "external", src.file), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line, i) => {
      const [address, text] = line.split("\t");
      const m = address.match(new RegExp(`^${work}\\.(\\d+)\\.(\\d+)\\.(\\d+)$`));
      if (!m || !text) throw new Error(`${src.file}:${i + 1}: not "address, text"`);
      if (!books.some((b) => b.n === Number(m[1]))) throw new Error(`${src.file}:${i + 1}: no book ${m[1]}`);
      return { address, text, path: m.slice(1).map(Number) };
    });
  if (rows.length < src.minTexts) throw new Error(`${src.file}: only ${rows.length} texts`);
  if (new Set(rows.map((r) => r.address)).size !== rows.length) throw new Error(`${src.file}: repeated addresses`);

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [src.source.id, src.source.title, src.source.url, src.source.license, src.source.notice, src.source.version, RETRIEVED_EXTERNAL],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, 'import:external', $3) RETURNING id`,
      [src.key, src.source.id, json({ texts: rows.length })],
    );
    const batchId = batch.rows[0].id;
    if (src.kind === "original") {
      await client.query(
        `INSERT INTO works (id, canon, category, titles, levels, status)
         VALUES ($1, 'external', $2, $3, $4, 'published') ON CONFLICT (id) DO NOTHING`,
        [work, src.work.category, json(src.work.titles), json(src.work.levels)],
      );
      const [bookLevel, chapterLevel, verseLevel] = src.work.levels.map((l) => l.key);
      const used = [...new Set(rows.map((r) => r.path[0]))];
      await client.query(
        `INSERT INTO addresses (address, work_id, level, names, batch_id)
         SELECT a::extensions.ltree, $3, $4, n::jsonb, $5 FROM unnest($1::text[], $2::text[]) AS t(a, n)`,
        [
          used.map((n) => `${work}.${n}`),
          used.map((n) => {
            const b = books.find((x) => x.n === n)!;
            return json({ ru: b.ru, short: b.short ?? b.ru, [src.language]: b.he ?? "" });
          }),
          work,
          bookLevel,
          batchId,
        ],
      );
      const chapters = [...new Set(rows.map((r) => `${work}.${r.path[0]}.${r.path[1]}`))];
      await client.query(
        `INSERT INTO addresses (address, work_id, level, batch_id)
         SELECT a::extensions.ltree, $2, $3, $4 FROM unnest($1::text[]) AS a`,
        [chapters, work, chapterLevel, batchId],
      );
      await client.query(
        `INSERT INTO addresses (address, work_id, level, ordinal, batch_id)
         SELECT a::extensions.ltree, $3, $4, o, $5 FROM unnest($1::text[], $2::int[]) AS t(a, o)`,
        [rows.map((r) => r.address), rows.map((_, i) => i + 1), work, verseLevel, batchId],
      );
    } else {
      const missing = await client.query(
        `SELECT a FROM unnest($1::text[]) AS a
         WHERE NOT EXISTS (SELECT 1 FROM addresses x WHERE x.address = a::extensions.ltree) LIMIT 5`,
        [rows.map((r) => r.address)],
      );
      if (missing.rowCount) throw new Error(`${src.file}: no address ${missing.rows.map((r) => r.a).join(", ")}`);
    }
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, translator, source_id, verification, is_primary, status, batch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'unverified', true, 'draft', $8)`,
      [src.versionId, work, src.language, src.kind, src.versionTitle, src.translator ?? null, src.source.id, batchId],
    );
    for (let i = 0; i < rows.length; i += 5000) {
      const part = rows.slice(i, i + 5000);
      await client.query(
        `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
         SELECT a::extensions.ltree, $4, c, p, $5 FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)`,
        [part.map((r) => r.address), part.map((r) => r.text), part.map((r) => plainKey(r.text)), src.versionId, batchId],
      );
    }
    await client.query("UPDATE text_versions SET status = 'published' WHERE id = $1", [src.versionId]);
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:external')`,
      [src.key, json({ batchId, version: src.versionId, texts: rows.length }), `Загрузка внешнего источника: ${src.work.titles.ru}, ${src.versionTitle}`],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${rows.length} texts).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Verses added later to an external translation already loaded: only the
// addresses the version does not have yet are inserted (published texts are
// never changed; adding is allowed). The Synodal chapters aligned by the
// versification mappings (data/sources/external/README.md), 31.10.2026.
const EXTERNAL_ADDITIONS = [{ key: "external:tanakh-ru:v2", file: "tanakh-ru.tsv", versionId: "tanakh.ru.synodal" }];

async function importExternalAdditions(client: pg.Client, src: (typeof EXTERNAL_ADDITIONS)[number]) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  const version = await client.query("SELECT source_id FROM text_versions WHERE id = $1", [src.versionId]);
  if (!version.rowCount) {
    console.log(`Import skipped: ${src.key} — no version ${src.versionId} yet.`);
    return;
  }
  const rows = readFileSync(join(DATA_DIR, "external", src.file), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"));
  await client.query("BEGIN");
  try {
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, 'import:external', '{}') RETURNING id`,
      [src.key, version.rows[0].source_id],
    );
    const batchId = batch.rows[0].id;
    const added = await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, $4, c, p, $5 FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)
       WHERE EXISTS (SELECT 1 FROM addresses x WHERE x.address = a::extensions.ltree)
         AND NOT EXISTS (SELECT 1 FROM texts y WHERE y.address = a::extensions.ltree AND y.version_id = $4)`,
      [rows.map((r) => r[0]), rows.map((r) => r[1]), rows.map((r) => plainKey(r[1])), src.versionId, batchId],
    );
    await client.query("UPDATE import_batches SET summary = $2 WHERE id = $1", [batchId, json({ added: added.rowCount })]);
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:external')`,
      [src.key, json({ batchId, version: src.versionId, added: added.rowCount }), "Добавлены стихи Синодального перевода в главах, сопоставленных по таблице нумераций Copenhagen Alliance"],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${added.rowCount} texts added).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Translations of the Quran, in the Hafs ayah numbering. None is the
// primary version: the primary text of the Quran is Hafs in Arabic.
type QuranTranslation = {
  key: string;
  actor: string;
  file: string;
  language: "ru" | "en";
  versionId: string;
  readingOrder: number; // the first of a language is shown until the reader chooses
  title: string;
  translator: string;
  reason: string;
  retrievedAt: string;
  source: { id: string; title: string; url: string; license: string; notice: string; version: string };
  read: (line: string) => { address: string; text: string };
};

// Kazan, 1894, from Wikisource: data/sources/sablukov/README.md.
const SABLUKOV: QuranTranslation = {
  key: "wikisource:sablukov-1894:v1",
  actor: "import:wikisource",
  file: join(DATA_DIR, "sablukov", "sablukov-ru.tsv"),
  language: "ru",
  versionId: "quran.ru.sablukov1894",
  readingOrder: 100,
  title: "Перевод Г. С. Саблукова (Казань, 1894, 2-е изд.)",
  translator: "Г. С. Саблуков",
  reason: "Загрузка русского перевода Корана: Г. С. Саблуков, 1894",
  retrievedAt: "2026-10-31",
  source: {
    id: "wikisource.sablukov-1894",
    title: "Викитека: Коран (Мухаммед; Саблуков)/1894 (ВТ), по скану «Коран - Г.С. Саблуков, 1894 г., 2-е издание.djvu»",
    url: "https://ru.wikisource.org/wiki/Коран_(Мухаммед;_Саблуков)/1894_(ВТ)",
    license: "Public Domain",
    notice:
      "Викитека: ЛИЦЕНЗИЯ = PD-old (переводчик умер в 1880 году). Текст — вычитка Викитеки в современной орфографии; нумерация аятов приведена к счёту Хафса: data/sources/sablukov/README.md.",
    version: "Викитека, страницы 5–534, загружены 2026-10-31",
  },
  read: (line) => {
    const [address, text] = line.split("\t");
    return { address, text };
  },
};

// QuranEnc.com allows republishing without any change of the words, with the
// source and the version named (data/sources/quranenc/README.md). A newer
// version of a translation is loaded beside the old one, under its own id.
const QURANENC_NOTICE =
  "Contents of the translations can be downloaded and re-published, with the following terms and conditions: No modification, addition, or deletion of the content. Clearly referring to the publisher and the source (QuranEnc.com). Mentioning the version number when re-publishing the translation. Notifying the source (QuranEnc.com) of any note on the translation. Updating the translation according to the latest version issued from the source (QuranEnc.com). Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.";

function quranenc(language: "ru" | "en", readingOrder: number, name: string, slug: string, version: string, date: string, title: string, translator: string, original: string): QuranTranslation {
  return {
    key: `quranenc:${name}:${version}`,
    actor: "import:quranenc",
    file: join(DATA_DIR, "quranenc", `${name}.tsv`),
    language,
    versionId: `quran.${language}.${slug}-${version.replaceAll(".", "-")}`,
    readingOrder,
    title: `${title}, версия ${version}`,
    translator,
    reason: `Загрузка ${language === "ru" ? "русского" : "английского"} перевода Корана с QuranEnc.com: ${translator}, версия ${version}`,
    retrievedAt: "2026-12-22",
    source: {
      id: `quranenc.${name.replace("_", "-")}`,
      title: `QuranEnc.com: ${original}`,
      url: `https://quranenc.com/en/browse/${name}`,
      license: "условия QuranEnc.com: без изменений, с указанием источника и версии",
      notice: QURANENC_NOTICE,
      version: `${version} (${date})`,
    },
    read: (line) => {
      const [address, text, notes] = line.split("\t").map((field) => field.replaceAll("\\n", "\n"));
      return { address, text: text && markTranslation(text, notes ?? "") };
    },
  };
}

const QURANENC = [
  quranenc("ru", 1, "russian_rwwad", "rwwad", "1.0.1", "29.03.2026", "Перевод центра «Рувад»", "Центр «Рувад»", "Russian Translation - Rowwad Translation Center"),
  quranenc("ru", 100, "russian_aboadel", "aboadel", "1.0.0", "14.02.2026", "Перевод Абу Аделя", "Абу Адель", "Russian Translation - Abu Adel"),
  quranenc("en", 1, "english_rwwad", "rwwad", "1.0.22", "09.12.2026", "Английский перевод центра «Рувад»", "Rowwad Translation Center", "English Translation - Rowwad Translation Center"),
  quranenc("en", 100, "english_saheeh", "saheeh", "1.1.2", "24.06.2025", "Английский перевод Noor International Center", "Noor International Center", "English Translation - Noor International Center"),
  quranenc("en", 100, "english_yacob", "yacob", "1.0.2", "20.12.2026", "Английский перевод Абдуллаха Хасана Якуба", "Abdullah Hasan Yaqoub", "English Translation - Abdullah Hasan Yaqoub"),
  quranenc("en", 100, "english_hilali_khan", "hilali_khan", "1.1.3", "04.11.2026", "Английский перевод Таки ад-Дина аль-Хилали и Мухаммада Мухсина Хана", "Hilali and Khan", "English Translation - Hilali and Khan"),
];

async function importQuranTranslation(client: pg.Client, tr: QuranTranslation) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [tr.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${tr.key} is already loaded.`);
    return;
  }
  const name = basename(tr.file);
  if (!existsSync(tr.file)) {
    console.log(`Import skipped: no ${name}.`);
    return;
  }
  const rows = readFileSync(tr.file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line, i) => {
      try {
        const row = tr.read(line);
        if (!/^quran\.\d+\.\d+$/.test(row.address) || !row.text) throw new Error('not "address, text"');
        return row;
      } catch (error) {
        throw new Error(`${name}:${i + 1}: ${(error as Error).message}`);
      }
    });
  const ayahs = new Set(rows.map((r) => r.address).filter((a) => !a.endsWith(".0"))).size;
  if (ayahs !== 6236) throw new Error(`${name}: ${ayahs} ayahs, expected 6236`);
  // The English notes are long: only the words of the translation itself are searched.
  const searchForm = (text: string) => (tr.language === "en" ? latinKey(translationWords(text)) : plainKey(text));

  await client.query("BEGIN");
  try {
    const missing = await client.query(
      `SELECT a FROM unnest($1::text[]) AS a
       WHERE NOT EXISTS (SELECT 1 FROM addresses x WHERE x.address = a::extensions.ltree) LIMIT 5`,
      [rows.map((r) => r.address)],
    );
    if (missing.rowCount) throw new Error(`${name}: no address ${missing.rows.map((r) => r.a).join(", ")}`);
    const src = tr.source;
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [src.id, src.title, src.url, src.license, src.notice, src.version, tr.retrievedAt],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, $3, $4) RETURNING id`,
      [tr.key, src.id, tr.actor, json({ texts: rows.length })],
    );
    const batchId = batch.rows[0].id;
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, translator, source_id, verification, is_primary, status, batch_id, reading_order)
       VALUES ($1, 'quran', $7, 'translation', $2, $3, $4, 'unverified', false, 'draft', $5, $6)`,
      [tr.versionId, tr.title, tr.translator, src.id, batchId, tr.readingOrder, tr.language],
    );
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, $4, c, p, $5 FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, c, p)`,
      [rows.map((r) => r.address), rows.map((r) => r.text), rows.map((r) => searchForm(r.text)), tr.versionId, batchId],
    );
    await client.query("UPDATE text_versions SET status = 'published' WHERE id = $1", [tr.versionId]);
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, $4)`,
      [tr.key, json({ batchId, version: tr.versionId, texts: rows.length }), tr.reason, tr.actor],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${tr.key} (${rows.length} texts).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Translations of selected hadiths from HadeethEnc.com, on the same terms as
// QuranEnc.com: data/sources/hadeethenc/README.md. The matches say which of our
// hadiths each one translates; one version for each collection and language.
const HADEETHENC_NOTICE =
  "Contents of the translations can be downloaded and republished under the following terms: No modification, addition, or deletion of the content. Clearly refer to the publisher and source (HadeethEnc.com). Mention the version number when republishing the translation. Notify the source (HadeethEnc.com) of any note on the translation. Update translations according to the latest version issued by the source. Do not include inappropriate advertisements when displaying the content.";
const HADEETHENC = [
  {
    language: "ru", version: "2.25.0", date: "20.06.2026", retrieved: "2026-12-22", entries: "hadeethenc-ru.tsv", matches: "matches.tsv", name: "Русский",
    reason: "Загрузка русских переводов избранных хадисов с HadeethEnc.com, версия 2.25.0",
  },
  {
    language: "en", version: "1.25.0", date: "10.05.2026", retrieved: "2026-12-23", entries: "hadeethenc-en.tsv", matches: "matches-en.tsv", name: "English",
    reason: "Загрузка английских переводов избранных хадисов с HadeethEnc.com, версия 1.25.0 (просьба автора 23.12.2026)",
  },
].map((x) => ({
  ...x,
  key: `hadeethenc:${x.language}:${x.version}`,
  dir: join(DATA_DIR, "hadeethenc"),
  versionId: (work: string) => `${work}.${x.language}.hadeethenc-${x.version.replaceAll(".", "-")}`,
  title: `Энциклопедия хадисов HadeethEnc.com, версия ${x.version}`,
  source: {
    id: `hadeethenc.${x.language}`,
    title: `HadeethEnc.com: Translated Prophetic Hadiths, ${x.name}`,
    url: `https://hadeethenc.com/${x.language}/home`,
    license: "условия HadeethEnc.com: без изменений, с указанием источника и версии",
    notice: HADEETHENC_NOTICE,
    version: `${x.version} (${x.date})`,
  },
}));

async function importHadeethenc(client: pg.Client, src: (typeof HADEETHENC)[number]) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  const lines = (name: string) => readFileSync(join(src.dir, name), "utf8").split("\n").filter(Boolean).map((line) => line.split("\t"));
  const entries = new Map(lines(src.entries).map(([id, , , text]) => [id, text.replaceAll("\\n", "\n")]));
  const rows = lines(src.matches).map(([address, id, share], i) => {
    const text = entries.get(id);
    if (!/^[a-z_]+(\.\d+)+$/.test(address) || !text || !/^(0\.9\d|1\.00)$/.test(share)) {
      throw new Error(`${src.matches}:${i + 1}: not "address, entry, share"`);
    }
    return { address, work: address.split(".")[0], text, share, url: `https://hadeethenc.com/${src.language}/browse/hadith/${id}` };
  });
  const works = [...new Set(rows.map((r) => r.work))];

  await client.query("BEGIN");
  try {
    const missing = await client.query(
      `SELECT a FROM unnest($1::text[]) AS a
       WHERE NOT EXISTS (SELECT 1 FROM addresses x WHERE x.address = a::extensions.ltree) LIMIT 5`,
      [rows.map((r) => r.address)],
    );
    if (missing.rowCount) throw new Error(`${src.matches}: no address ${missing.rows.map((r) => r.a).join(", ")}`);
    const { source } = src;
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [source.id, source.title, source.url, source.license, source.notice, source.version, src.retrieved],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, 'import:hadeethenc', $3) RETURNING id`,
      [src.key, source.id, json({ texts: rows.length, works })],
    );
    const batchId = batch.rows[0].id;
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, translator, source_id, verification, is_primary, status, batch_id)
       SELECT v, w, $6, 'translation', $3, 'HadeethEnc.com', $4, 'unverified', false, 'draft', $5
       FROM unnest($1::text[], $2::text[]) AS t(v, w)`,
      [works.map(src.versionId), works, src.title, source.id, batchId, src.language],
    );
    const versions = rows.map((r) => src.versionId(r.work));
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, v, c, p, $5 FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS t(a, v, c, p)`,
      [rows.map((r) => r.address), versions, rows.map((r) => r.text), rows.map((r) => (src.language === "en" ? latinKey : plainKey)(r.text)), batchId],
    );
    await client.query(
      `INSERT INTO text_matches (address, version_id, url, share)
       SELECT a::extensions.ltree, v, u, s FROM unnest($1::text[], $2::text[], $3::text[], $4::numeric[]) AS t(a, v, u, s)`,
      [rows.map((r) => r.address), versions, rows.map((r) => r.url), rows.map((r) => r.share)],
    );
    await client.query("UPDATE text_versions SET status = 'published' WHERE batch_id = $1", [batchId]);
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:hadeethenc')`,
      [src.key, json({ batchId, texts: rows.length, works }), src.reason],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${rows.length} texts).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Working translations of this project (docs/TRANSLATION.md): not checked by a
// specialist, so they stand after every published translation of the same text.
const WORKING = [
  { part: 1, name: "hadith.tsv", title: "первая часть", reason: "Рабочие переводы хадисов из подборок ассистента, с пометкой (решение автора 22.12.2026)" },
  { part: 2, name: "hadith-2.tsv", title: "вторая часть", reason: "Рабочие переводы хадисов раздела «Правда ли, что…», с пометкой (решение автора 22.12.2026)" },
  { part: 3, name: "hadith-3.tsv", title: "третья часть", reason: "Рабочие переводы хадисов раздела «Путь за 5 минут», с пометкой (решение автора 22.12.2026)" },
  { part: 4, name: "hadith-4.tsv", title: "четвёртая часть", reason: "Рабочие переводы текстов темы «Последняя болезнь пророка», с пометкой (решение автора 22.12.2026)" },
  { part: 5, name: "hadith-5.tsv", title: "пятая часть", reason: "Рабочие переводы к новым утверждениям «Правда ли, что…», с пометкой (решение автора 22.12.2026)" },
  { part: 6, name: "hadith-6.tsv", title: "шестая часть", reason: "Рабочие переводы текстов темы «Изгнание иудеев и христиан из Аравии», с пометкой (решение автора 23.12.2026)" },
  { part: 7, name: "hadith-7.tsv", title: "седьмая часть", reason: "Рабочие переводы хадисов всех черновиков тем, с пометкой (просьба автора 23.12.2026)" },
  { part: 8, name: "hadith-8.tsv", title: "восьмая часть", reason: "Рабочие переводы текстов темы «Споры об искажении (тахриф)», с пометкой (просьба автора 23.12.2026)" },
  { part: 9, name: "hadith-9.tsv", title: "девятая часть", reason: "Рабочие переводы текстов темы о мусхафах сподвижников, с пометкой (просьба автора 23.12.2026)" },
  { part: 10, name: "hadith-10.tsv", title: "десятая часть", reason: "Рабочие переводы текстов темы о семи харфах, с пометкой (просьба автора 23.12.2026)" },
  { part: 11, name: "hadith-11.tsv", title: "одиннадцатая часть", reason: "Рабочие переводы текстов темы о мусхафе Усмана, с пометкой (просьба автора 23.12.2026)" },
  { part: 12, name: "hadith-12.tsv", title: "двенадцатая часть", reason: "Рабочие переводы текстов тем о собирании Корана при Абу Бакре и о записи Корана, с пометкой (просьба автора 27.12.2026)" },
  { part: 13, name: "hadith-13.tsv", title: "тринадцатая часть", reason: "Рабочие переводы текстов тем о точках и огласовках и о пропавших аятах, с пометкой (просьба автора 27.12.2026)" },
  { part: 14, name: "hadith-14.tsv", title: "четырнадцатая часть", reason: "Рабочие переводы текстов темы о хадже (первая половина: происхождение обрядов), с пометкой (просьба автора 27.12.2026)" },
  { part: 15, name: "hadith-15.tsv", title: "пятнадцатая часть", reason: "Рабочие переводы текстов темы о хадже (вторая половина: порядок хаджа, мута, прощальный хадж), с пометкой (просьба автора 27.12.2026)" },
  { part: 16, name: "hadith-16.tsv", title: "шестнадцатая часть", reason: "Рабочие переводы текстов темы о намазе (первая половина: предписание молитвы, её времена, смена киблы, число ракаатов), с пометкой (просьба автора 27.12.2026)" },
  { part: 17, name: "hadith-17.tsv", title: "семнадцатая часть", reason: "Рабочие переводы текстов темы о намазе (вторая половина: молиться, как молился пророк; соединение двух молитв), с пометкой (просьба автора 27.12.2026)" },
  { part: 18, name: "hadith-18.tsv", title: "восемнадцатая часть", reason: "Рабочие переводы текстов темы о закяте (первая половина: предписание закята, письмо Абу Бакра, главы «аль-Кафи» о закяте и о пятой части), с пометкой (просьба автора 27.12.2026)" },
  { part: 19, name: "hadith-19.tsv", title: "девятнадцатая часть", reason: "Рабочие переводы текстов темы о закяте (вторая половина: милостыня разговения и наименьшее количество, с которого берут закят), с пометкой (просьба автора 28.12.2026)" },
  { part: 20, name: "hadith-20.tsv", title: "двадцатая часть", reason: "Рабочие переводы текстов трёх тем о войне: хадисы, на которые ссылается вторая сторона, с пометкой (просьба автора 28.12.2026)" },
  { part: 21, name: "hadith-21.tsv", title: "двадцать первая часть", reason: "Рабочие переводы текстов трёх тем («Кум», «Земля на нуне», «Оценки аль-Хакима»): хадисы, на которые они теперь ссылаются, с пометкой (просьба автора 28.12.2026)" },
  { part: 22, name: "hadith-22.tsv", title: "двадцать вторая часть", reason: "Рабочие переводы текстов темы о посте (первая половина: пост в день ашура до рамадана и после), с пометкой (просьба автора 02.01.2027)" },
  { part: 23, name: "hadith-23.tsv", title: "двадцать третья часть", reason: "Рабочие переводы текстов темы о посте (вторая половина: правила поста и главы «аль-Кафи») и пропущенных частей хадисов у Муслима (703–706, 1288, 1452), с пометкой (просьба автора 02.01.2027, вторая часть)" },
  {
    part: 1, name: "hadith.tsv", title: "на английский", language: "en",
    reason: "Рабочие английские переводы тех же хадисов рядом с русскими, с пометкой (решение автора 23.12.2026)",
  },
  {
    part: 2, name: "hadith-2.tsv", title: "на английский, вторая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы «Изгнание иудеев и христиан из Аравии», с пометкой (решение автора 23.12.2026)",
  },
  {
    part: 3, name: "hadith-3.tsv", title: "на английский, третья часть", language: "en",
    reason: "Рабочие английские переводы хадисов всех черновиков тем, с пометкой (просьба автора 23.12.2026)",
  },
  {
    part: 4, name: "hadith-4.tsv", title: "на английский, четвёртая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы «Споры об искажении (тахриф)», с пометкой (просьба автора 23.12.2026)",
  },
  {
    part: 5, name: "hadith-5.tsv", title: "на английский, пятая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о мусхафах сподвижников, с пометкой (просьба автора 23.12.2026)",
  },
  {
    part: 6, name: "hadith-6.tsv", title: "на английский, шестая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о семи харфах, с пометкой (просьба автора 23.12.2026)",
  },
  {
    part: 7, name: "hadith-7.tsv", title: "на английский, седьмая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о мусхафе Усмана, с пометкой (просьба автора 23.12.2026)",
  },
  {
    part: 8, name: "hadith-8.tsv", title: "на английский, восьмая часть", language: "en",
    reason: "Рабочие английские переводы текстов тем о собирании Корана при Абу Бакре и о записи Корана, с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 9, name: "hadith-9.tsv", title: "на английский, девятая часть", language: "en",
    reason: "Рабочие английские переводы текстов тем о точках и огласовках и о пропавших аятах, с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 10, name: "hadith-10.tsv", title: "на английский, десятая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о хадже (первая половина: происхождение обрядов), с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 11, name: "hadith-11.tsv", title: "на английский, одиннадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о хадже (вторая половина: порядок хаджа, мута, прощальный хадж), с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 12, name: "hadith-12.tsv", title: "на английский, двенадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о намазе (первая половина: предписание молитвы, её времена, смена киблы, число ракаатов), с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 13, name: "hadith-13.tsv", title: "на английский, тринадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о намазе (вторая половина: молиться, как молился пророк; соединение двух молитв), с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 14, name: "hadith-14.tsv", title: "на английский, четырнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о закяте (первая половина: предписание закята, письмо Абу Бакра, главы «аль-Кафи» о закяте и о пятой части), с пометкой (просьба автора 27.12.2026)",
  },
  {
    part: 15, name: "hadith-15.tsv", title: "на английский, пятнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о закяте (вторая половина: милостыня разговения и наименьшее количество, с которого берут закят), с пометкой (просьба автора 28.12.2026)",
  },
  {
    part: 16, name: "hadith-16.tsv", title: "на английский, шестнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов трёх тем о войне: хадисы, на которые ссылается вторая сторона, с пометкой (просьба автора 28.12.2026)",
  },
  {
    part: 17, name: "hadith-17.tsv", title: "на английский, семнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов трёх тем («Кум», «Земля на нуне», «Оценки аль-Хакима»): хадисы, на которые они теперь ссылаются, с пометкой (просьба автора 28.12.2026)",
  },
  {
    part: 18, name: "hadith-18.tsv", title: "на английский, восемнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о посте (первая половина: пост в день ашура до рамадана и после), с пометкой (просьба автора 02.01.2027)",
  },
  {
    part: 19, name: "hadith-19.tsv", title: "на английский, девятнадцатая часть", language: "en",
    reason: "Рабочие английские переводы текстов темы о посте (вторая половина: правила поста и главы «аль-Кафи») и пропущенных частей хадисов у Муслима (703–706, 1288, 1452), с пометкой (просьба автора 02.01.2027, вторая часть)",
  },
].map(({ part, name, title, reason, language = "ru" }) => ({
  key: `working:${language}:hadith-${part}`,
  name,
  language,
  versionId: (work: string) => `${work}.${language}.working-${part}`,
  title: `Рабочий перевод проекта «Манба», ${title}`,
  sourceId: "manba.working",
  reason,
}));

async function importWorking(client: pg.Client, src: (typeof WORKING)[number]) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [src.key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${src.key} is already loaded.`);
    return;
  }
  const rows = readFileSync(join(DATA_DIR, `working-${src.language}`, src.name), "utf8").split("\n").filter(Boolean).map((line, i) => {
    const [address, text, note = ""] = line.split("\t");
    if (!/^[a-z_]+(\.\d+)+$/.test(address) || !text) throw new Error(`${src.name}:${i + 1}: not "address, text, note"`);
    return { address, version: src.versionId(address.split(".")[0]), text: text.replaceAll("\\n", "\n"), note };
  });
  const works = [...new Set(rows.map((r) => r.address.split(".")[0]))];

  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO sources (id, title, url, license, license_text, version, retrieved_at)
       VALUES ($1, 'Рабочий перевод проекта «Манба»', '/', 'собственный текст проекта', 'Специалистом не проверен.', '1', '2026-12-22')
       ON CONFLICT (id) DO NOTHING`,
      [src.sourceId],
    );
    const batch = await client.query(
      `INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, $2, 'import:working', $3) RETURNING id`,
      [src.key, src.sourceId, json({ texts: rows.length, works })],
    );
    const batchId = batch.rows[0].id;
    await client.query(
      `INSERT INTO text_versions
         (id, work_id, language, kind, title, translator, source_id, verification, is_primary, status, batch_id, reading_order)
       SELECT v, w, $6, 'translation', $3, 'Рабочий перевод', $4, 'unverified', false, 'published', $5, 200
       FROM unnest($1::text[], $2::text[]) AS t(v, w)`,
      [works.map(src.versionId), works, src.title, src.sourceId, batchId, src.language],
    );
    await client.query(
      `INSERT INTO texts (address, version_id, content, search_plain, batch_id)
       SELECT a::extensions.ltree, v, c, p, $5 FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS t(a, v, c, p)`,
      [rows.map((r) => r.address), rows.map((r) => r.version), rows.map((r) => r.text), rows.map((r) => (src.language === "en" ? latinKey : plainKey)(r.text)), batchId],
    );
    const noted = rows.filter((r) => r.note);
    await client.query(
      `INSERT INTO translation_notes (address, version_id, note)
       SELECT a::extensions.ltree, v, n FROM unnest($1::text[], $2::text[], $3::text[]) AS t(a, v, n)`,
      [noted.map((r) => r.address), noted.map((r) => r.version), noted.map((r) => r.note)],
    );
    await client.query(
      `INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
       VALUES ('import_batch', $1, 'created', $2, $3, 'import:working')`,
      [src.key, json({ batchId, texts: rows.length, works }), src.reason],
    );
    await client.query("COMMIT");
    console.log(`Import done: ${src.key} (${rows.length} texts).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

// Drafts that cite books loaded on the same start. Their migrations run before
// this import and find the addresses missing, so they return; running them
// again here is what fills the drafts on that same start. Each one checks
// that its rows are not there yet, so running it twice changes nothing.
// The sira drafts and the table «Версии рядом» (095) on them come after so
// that a fresh database (CI) has them too.
const DRAFTS_AFTER_IMPORT = [
  "064_slavery_books.sql",
  "085_blasphemy_draft.sql",
  "090_caucasus_conquest_draft.sql",
  "091_zaynab_draft.sql",
  "092_rayhana_draft.sql",
  "093_khaybar_draft.sql",
  "095_topic_versions.sql",
  "096_topic_sira_events.sql",
  "097_topic_places.sql",
  "098_gharaniq_draft.sql",
  "099_sihr_draft.sql", "100_parents_draft.sql", "102_hakim_mustadrak_draft.sql", "104_qadar_draft.sql", "105_divine_attributes_draft.sql", "108_prophetic_medicine_draft.sql", "109_tahrif_scriptures_draft.sql", "110_parallels_gospel_drafts.sql", "111_necessity_draft.sql", "112_hadith_authentication_draft.sql", "124_last_illness_draft.sql", "126_last_illness_words.sql", "130_quotes_drafts.sql",
  "133_arabia_expulsion_draft.sql", "138_hijaz_quote.sql", "139_war_topics_sides.sql", "140_three_drafts_sides.sql", "141_parallels_readings.sql",
];

// The Russian and the English of the Arabic quotations of topics
// (docs/TRANSLATION.md). A file is one batch: a new key replaces its rows.
const QUOTES = [
  { language: "ru", key: "working:ru:quotes:9" },
  { language: "en", key: "working:en:quotes:6" },
];

async function importQuoteTranslations(client: pg.Client, { language, key }: (typeof QUOTES)[number]) {
  const done = await client.query("SELECT 1 FROM import_batches WHERE key = $1", [key]);
  if (done.rowCount) {
    console.log(`Import skipped: ${key} is already loaded.`);
    return;
  }
  const rows = readFileSync(join(DATA_DIR, `working-${language}`, "quotes.tsv"), "utf8").split("\n").filter(Boolean).map((line, i) => {
    // The fourth column: the published version the words are from (an ayah).
    const [address, quote, content, version = null] = line.split("\t");
    if (!/^[a-z_]+(\.\d+)+$/.test(address) || !quote || !content) throw new Error(`quotes.tsv:${i + 1}: not "address, quotation, translation"`);
    return { address, quote, content, version };
  });
  await client.query("BEGIN");
  try {
    await client.query(
      "INSERT INTO import_batches (key, source_id, actor, summary) VALUES ($1, 'manba.working', 'import:working', $2)",
      [key, json({ quotes: rows.length })],
    );
    await client.query("DELETE FROM quote_translations WHERE language = $1", [language]);
    // Only a quotation that stands in the Arabic text word for word; a line
    // break or the number of a footnote of the edition may stand inside it.
    // The heading of a chapter of al-Bukhari is quoted under a hadith of that chapter.
    const added = await client.query(
      `INSERT INTO quote_translations (address, quote, content, source_id, version_id, language)
       SELECT r.address::extensions.ltree, r.quote, r.content, coalesce(tr.source_id, 'manba.working'), tr.id, $2
       FROM jsonb_to_recordset($1::jsonb) AS r(address text, quote text, content text, version text)
       LEFT JOIN text_versions tr ON tr.id = r.version AND tr.language = $2
       WHERE EXISTS (SELECT 1 FROM texts t JOIN text_versions v ON v.id = t.version_id AND v.is_primary AND v.language = 'ar'
                     WHERE t.address = r.address::extensions.ltree AND position(regexp_replace(r.quote, '[\\s\\d()\\[\\]]+', '', 'g') IN regexp_replace(t.content, '[\\s\\d()\\[\\]]+', '', 'g')) > 0
                       UNION ALL
                       SELECT 1 FROM work_sections s JOIN text_versions v ON v.id = s.version_id AND v.is_primary AND v.language = 'ar'
                       WHERE v.work_id = subpath(r.address::extensions.ltree, 0, 1)::text
                         AND (position(r.quote IN s.title) > 0 OR position(r.quote IN s.intro) > 0))
         AND (r.version IS NULL OR tr.id IS NOT NULL)`,
      [json(rows), language],
    );
    if (added.rowCount !== rows.length) throw new Error(`quotes.tsv: ${rows.length - added.rowCount!} quotations are not in their texts`);
    await client.query("COMMIT");
    console.log(`Import done: ${key} (${rows.length} quotations).`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function applyDraftsAfterImport(client: pg.Client) {
  for (const name of DRAFTS_AFTER_IMPORT) {
    const file = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "db", "migrations", name);
    await client.query(readFileSync(file, "utf8"));
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("Import skipped: DATABASE_URL is not set.");
    return;
  }
  const client = new pg.Client({
    // A connection that hangs must fail, not keep the deploy waiting.
    connectionTimeoutMillis: 30_000,
    keepAlive: true,
    ...databaseConnection(process.env.DATABASE_URL),
  });
  await client.connect();
  try {
    await client.query("SET search_path TO public, library, extensions");
    await importTanzil(client);
    await importTanzilSimple(client);
    await importOpenitiHadith(client, BUKHARI);
    await importOpenitiHadith(client, MUSLIM);
    for (const src of [ABU_DAWUD, TIRMIDHI, NASAI, IBN_MAJAH, AHMAD, KAFI]) await importOpenitiHadith(client, src);
    await importSimilarTexts(client);
    await importOpenitiHadith(client, IBN_HISHAM);
    await importOpenitiHadith(client, IBN_KATHIR);
    for (const src of [MASAHIF, FADAIL_ABU_UBAYD, SABAA_IBN_MUJAHID, ANSAB_BALADHURI]) await importOpenitiHadith(client, src);
    for (const src of [MAGHAZI_WAQIDI, TARIKH_KHALIFA, TARIKH_TABARI, ASNAM]) await importOpenitiHadith(client, src);
    for (const src of SCIENCE_BOOKS) await importOpenitiHadith(client, src);
    for (const src of DISPUTE_BOOKS) await importOpenitiHadith(client, src);
    await importOpenitiHadith(client, MUSANNAF);
    await importOpenitiHadith(client, MUSTADRAK);
    for (const src of EXTERNAL_SOURCES) await importExternal(client, src);
    for (const src of EXTERNAL_ADDITIONS) await importExternalAdditions(client, src);
    // After the texts of other religions too: links of «Истоки и связи» cite them.
    await applyDraftsAfterImport(client);
    for (const tr of [SABLUKOV, ...QURANENC]) await importQuranTranslation(client, tr);
    for (const src of HADEETHENC) await importHadeethenc(client, src);
    for (const src of WORKING) await importWorking(client, src);
    for (const src of QUOTES) await importQuoteTranslations(client, src);
  } finally {
    // As in migrate.mjs: a goodbye without an answer must not hold up the start.
    await Promise.race([client.end().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 5_000))]);
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(`Import failed: ${error.message}`);
    process.exit(1);
  },
);
