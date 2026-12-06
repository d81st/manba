// References to books cited by their own scheme: the Sira of Ibn Hisham by
// volume and page of its edition ("Ибн Хишам 1:235", a piece of a page
// "1:235b": a page is cut only where a chapter starts on it); the Tafsir of
// Ibn Kathir by surah and ayah ("Ибн Касир 2:255": the comment on ayah 255,
// 2:0 what is said of the surah before its first ayah, 0:12 a part of the
// introduction, 2:125b the second comment on one ayah). Kitab al-Sab'a of Ibn
// Mujahid and Ansab al-ashraf of al-Baladhuri are cited by volume and page as
// the Sira ("Ибн Муджахид 1:120", "Ансаб 5:175"), and so are the books on the
// Prophet's life: "Вакиди 1:2", "Халифа 1:64", "Табари 2:412", and the books of
// «Ислам и наука»: "Усайбиа 1:437", "Тахафут 1:307", "Иткан 4:24". No database here.
import { parseHadithQuery, parseVariant, variantLetters } from "./hadith-query.ts";

export type BookScheme = "page" | "ayah";
// label — how a reference is written back in forms.
export const BOOKS: Record<string, { names: string[]; label: string; scheme: BookScheme }> = {
  ibn_hisham: { names: ["ибн хишам", "ибн хишама", "сира ибн хишама", "ibn hisham"], label: "Ибн Хишам", scheme: "page" },
  tafsir_ibn_kathir: {
    names: ["ибн касир", "ибн касира", "тафсир ибн касира", "ibn kathir"],
    label: "Ибн Касир",
    scheme: "ayah",
  },
  sabaa_ibn_mujahid: {
    names: ["ибн муджахид", "ибн муджахида", "китаб ас-саба", "ibn mujahid"],
    label: "Ибн Муджахид",
    scheme: "page",
  },
  ansab_baladhuri: {
    names: ["ансаб", "ансаб аль-ашраф", "балазури ансаб", "ansab"],
    label: "Ансаб",
    scheme: "page",
  },
  maghazi_waqidi: { names: ["вакиди", "аль-вакиди", "магази", "waqidi"], label: "Вакиди", scheme: "page" },
  tarikh_khalifa: {
    names: ["халифа", "халифа ибн хаййат", "тарих халифы", "khalifa"],
    label: "Халифа",
    scheme: "page",
  },
  tarikh_tabari: { names: ["табари", "ат-табари", "тарих ат-табари", "tabari"], label: "Табари", scheme: "page" },
  // «Ислам и наука» (31.10.2026).
  uyun_anba: { names: ["усайбиа", "ибн аби усайбиа", "уюн аль-анба", "usaybia"], label: "Усайбиа", scheme: "page" },
  ikhbar_ulama: { names: ["кифти", "аль-кифти", "ихбар аль-уляма", "qifti"], label: "Кифти", scheme: "page" },
  sharh_isharat_tusi: { names: ["туси", "ат-туси", "шарх аль-ишарат", "tusi"], label: "Туси", scheme: "page" },
  tahafut_ghazali: { names: ["тахафут", "тахафут аль-фалясифа", "tahafut"], label: "Тахафут", scheme: "page" },
  munqidh_ghazali: { names: ["мункыз", "аль-мункыз", "munqidh"], label: "Мункыз", scheme: "page" },
  jawahir_quran_ghazali: { names: ["джавахир", "джавахир аль-куран", "jawahir"], label: "Джавахир", scheme: "page" },
  ighathat_lahfan: { names: ["игаса", "игасат аль-ляхфан", "ighatha"], label: "Игаса", scheme: "page" },
  muwafaqat_shatibi: { names: ["мувафакат", "аль-мувафакат", "шатиби", "muwafaqat"], label: "Мувафакат", scheme: "page" },
  itqan_suyuti: { names: ["иткан", "аль-иткан", "itqan"], label: "Иткан", scheme: "page" },
  iqtida_sirat: { names: ["иктида", "иктида ас-сират", "иктида ас-сират аль-мустаким", "iqtida"], label: "Иктида", scheme: "page" },
  ahkam_dhimma: { names: ["ахкам", "ахкам ахль аз-зимма", "ahkam ahl al-dhimma"], label: "Ахкам", scheme: "page" },
  umm_shafii: { names: ["умм", "аль-умм", "китаб аль-умм", "umm"], label: "Умм", scheme: "page" },
  hidaya: { names: ["хидая", "аль-хидая", "hidaya"], label: "Хидая", scheme: "page" },
  kharaj_abu_yusuf: { names: ["харадж", "китаб аль-харадж", "kharaj"], label: "Харадж", scheme: "page" },
  ikhtilaf_aimma: { names: ["ихтиляф", "ихтиляф аль-аимма", "ikhtilaf"], label: "Ихтиляф", scheme: "page" },
  bidayat_mujtahid: { names: ["бидая", "бидаят аль-муджтахид", "bidaya"], label: "Бидая", scheme: "page" },
  sarim_maslul: { names: ["сарим", "ас-сарим аль-маслюль", "sarim"], label: "Сарим", scheme: "page" },
  futuh_buldan: { names: ["футух", "футух аль-булдан", "futuh"], label: "Футух", scheme: "page" },
  mughni: { names: ["мугни", "аль-мугни", "ибн кудама", "ибн кудамы", "mughni"], label: "Мугни", scheme: "page" },
  mizan_itidal: { names: ["мизан", "мизан аль-итидаль", "mizan"], label: "Мизан", scheme: "page" },
  furusiyya: { names: ["фурусийя", "аль-фурусийя", "furusiyya"], label: "Фурусийя", scheme: "page" },
  irshad_mufid: { names: ["иршад", "аль-иршад", "муфид", "аль-муфид", "irshad"], label: "Иршад", scheme: "page" },
  majmu_fatawa: { names: ["маджму", "маджму аль-фатава", "маджму аль фатава", "majmu"], label: "Маджму", scheme: "page" },
  zad_maad: { names: ["зад", "зад аль-маад", "zad"], label: "Зад", scheme: "page" },
  tarikh_ibn_khaldun: { names: ["ибн хальдун", "мукаддима", "khaldun"], label: "Ибн Хальдун", scheme: "page" },
  asnam: { names: ["аснам", "аль-аснам", "китаб аль-аснам", "ибн аль-кальби", "ибн кальби", "asnam"], label: "Аснам", scheme: "page" },
};
export const BOOK_IDS = Object.keys(BOOKS);

export function isBook(work: string) {
  return work in BOOKS;
}

export function bookScheme(work: string): BookScheme {
  return BOOKS[work]?.scheme ?? "page";
}

// [1, 235] or [1, 235, 2] -> "1:235", "1:235b"; the letter only when the page has several pieces.
export function pageLabel(path: number[], pieces = 2) {
  const [volume, page, piece] = path;
  return `${volume}:${page}${piece !== undefined && pieces > 1 ? variantLetters(piece) : ""}`;
}

// A text of a book as written: pages of the Sira, surah:ayah of a tafsir
// ("2:125b" for the second comment on 2:125).
export function bookLabel(work: string, path: number[], pieces?: number) {
  if (bookScheme(work) === "page") return pageLabel(path, pieces);
  const [sura, ayah, part] = path;
  return `${sura}${ayah !== undefined ? `:${ayah}` : ""}${part ? variantLetters(part) : ""}`;
}

// "1:235", "1:235b", "1.235", "1.235.2" -> [1, 235] or [1, 235, 2].
export function parsePageRef(text: string): number[] | null {
  const m = text.trim().match(/^(\d{1,2})[:.](\d{1,4})(?:([a-zа-я]{1,2})|\.(\d{1,2}))?$/i);
  if (!m) return null;
  const [volume, page] = [Number(m[1]), Number(m[2])];
  if (volume < 1 || page < 1) return null;
  if (m[3]) {
    const piece = parseVariant(m[3].toLowerCase());
    return piece ? [volume, page, piece] : null;
  }
  return m[4] ? [volume, page, Number(m[4])] : [volume, page];
}

// "2:255", "2:125b", "2.125.2", "2:0", "0:12" -> [2, 255], [2, 125, 2], …
function parseAyahRef(text: string): number[] | null {
  const m = text.trim().match(/^(\d{1,3})[:.](\d{1,3})(?:([a-zа-я])|\.(\d))?$/i);
  if (!m) return null;
  const [sura, ayah] = [Number(m[1]), Number(m[2])];
  if (sura > 114 || (sura === 0 && ayah === 0)) return null;
  const part = m[3] ? parseVariant(m[3].toLowerCase()) : m[4] ? Number(m[4]) : null;
  if (part === 1) return [sura, ayah];
  return part ? [sura, ayah, part] : [sura, ayah];
}

export function parseBookPath(work: string, text: string) {
  return bookScheme(work) === "page" ? parsePageRef(text) : parseAyahRef(text);
}

export function bookPath(work: string, path: number[]) {
  return `/library/${work}/${path.join(".")}`;
}

export function bookAnchor(path: number[]) {
  return `p-${path.join("-")}`;
}

const NAMES = Object.entries(BOOKS)
  .flatMap(([work, { names }]) => names.map((name) => ({ work, name })))
  .sort((a, b) => b.name.length - a.name.length);

// "Ибн Хишам 1:235b" -> ibn_hisham.1.235.2, "Ибн Касир 2:255" -> tafsir_ibn_kathir.2.255
export function parseBookRef(text: string): string | null {
  const lower = text.trim().toLowerCase().replace(/\s+/g, " ");
  for (const { work, name } of NAMES) {
    if (!lower.startsWith(`${name} `)) continue;
    const path = parseBookPath(work, lower.slice(name.length + 1));
    return path ? [work, ...path].join(".") : null;
  }
  return null;
}

// ibn_hisham.1.235.2 -> "Ибн Хишам 1:235b"
export function formatBookRef(address: string) {
  const [work, ...rest] = address.split(".");
  return `${BOOKS[work]?.label ?? work} ${bookLabel(work, rest.map(Number))}`;
}

// A reference inside running text: "… см. Ибн Хишам 1:235b …".
const NAME_PATTERN = NAMES.map(({ name }) => name.replace(/ /g, "\\s+")).join("|");
export const BOOK_REFERENCE = new RegExp(
  `(?<![\\p{L}])(${NAME_PATTERN})\\s+(\\d{1,3}[:.]\\d{1,4}(?:[a-zа-я]{1,2})?)(?![\\p{L}\\d:]|\\.\\d)`,
  "giu",
);

export function referencedBook(name: string) {
  const lower = name.toLowerCase().replace(/\s+/g, " ");
  return NAMES.find((n) => n.name === lower)?.work ?? null;
}

export type BookQuery =
  | { kind: "empty" }
  | { kind: "unsupported" }
  | { kind: "ref"; path: number[] }
  | { kind: "text"; words: string[]; diacritics: boolean };

// The search box of a book: a page or an ayah ("1:235", "Ибн Хишам 1:235", "2:255")
// or Arabic words, read the same way as in the hadith search.
export function parseBookQuery(input: string, work: string): BookQuery {
  const query = input.trim();
  if (!query) return { kind: "empty" };
  const named = parseBookRef(query);
  if (named) {
    const [book, ...path] = named.split(".");
    return book === work ? { kind: "ref", path: path.map(Number) } : { kind: "unsupported" };
  }
  const page = parseBookPath(work, query);
  if (page) return { kind: "ref", path: page };
  const parsed = parseHadithQuery(query);
  return parsed.kind === "text" || parsed.kind === "empty" ? parsed : { kind: "unsupported" };
}
