// Recognising a question (migration 118): which of the prepared questions the
// reader asks, in other words, in another order, with a typing mistake. Our
// own rules, no language model; no database here, so everything is unit-tested.
import { latinKey, plainKey } from "@/shared/text/plain-key";
import { MAX_QUESTION, stemEn, stemRu } from "./assistant.analysis";

// A prepared question with the ways people word it.
export type Phrased = { slug: string; phrases: string[]; related?: string[] };

export type Match = {
  answers: string[]; // recognised: one question, or two asked together
  maybe: string[]; // near ones, offered to choose from
  rest: string[]; // stems of the question's words the recognised answers do not cover
};

// Words that do not tell one question from another (in the search form of
// plain-key.ts: й -> и). Not the list of the search: "ад" is a word here.
const STOP = new Set(
  (
    "что как о об обо про в во на и а но или ли же бы по с со у к ко из за от до для при без над под это этот эта эти то " +
    "тот та те там тут был была были было быть будет его ее их им ему она он они оно мне меня мои моя мы вы ты я нам нас вам тебя " +
    "кто где когда почему зачем какои какая какое какие каков каким какую каких чем чего кого кому чему ком чеи отчего " +
    "говорится говорит говорят сказано написано сказал пишут считается считают значит означает говорил думает думают относится " +
    "расскажи расскажите покажи покажите наиди наидите объясни объясните скажи скажите подскажите пожалуиста хочу знать узнать стать " +
    "можно нужно нельзя надо обязательно должен должна должны разрешено разрешается запрещено запрещен запрещает разрешает допустимо дозволено " +
    "харам халяльно грех грешно ли все всех всего весь вся также тоже еще уже только очень более самыи такое такои такая такие " +
    "есть если ислам ислама исламе исламом исламу коран корана коране мусульманам мусульмане мусульманин мусульманину мусульман " +
    "не ни носить носят носит может могут мог могла имеет иметь относиться относится отношение правильно существует существуют много немного после кушать едят " +
    "мусульманка мусульманке мусульманкои мусульманки мусульманок " +
    "делать сделать стоит вообще правда именно верят верит верю хочется человек человеку люди шариат шариату " +
    "a an the and or but if of in on at to for from by with without about as into over under is are was were be been am do does did " +
    "have has had can could may might must shall should will would not no this that these those there it its he him his she her they them their " +
    "we us our you your i me my who whom whose what when where why how which many much say says said tell mean means show find explain please " +
    "allowed forbidden haram halal permissible islam islamic muslim muslims quran koran according really"
  ).split(" "),
);

// Kept whole: cutting the ending would make them other words ("сунна").
const WHOLE = /^(суннит|закят|завет|совет)/;

// The stem of a word for comparing questions. Beside the endings of nouns
// those of verbs are cut: "молиться", "молятся" and "молимся" are one word.
export function matchStem(token: string): string | null {
  const plain = plainKey(token);
  if (!plain || STOP.has(plain)) return null;
  if (/^\d+$/.test(plain)) return plain.length < 3 ? plain : null;
  if (!/[а-я]/.test(plain)) {
    const key = latinKey(token);
    return key.length >= 3 && !STOP.has(key) ? stemEn(key).replace(/(?<=\w{4})ing$/, "") : null;
  }
  const kept = plain.match(WHOLE);
  if (kept) return kept[0];
  const word = plain.replace(/(?<=.{4})(ся|сь)$/, "");
  const cut = word.replace(/(?<=.{3})(ывать|ивать|аться|ить|ать|ять|еть|уть|ешь|ишь|ит|ет|ют|ят|ут|ил|ал|ял|ла|ли|им|ем)$/, "");
  if (cut !== word) return cut;
  const stem = stemRu(word);
  return stem.length >= 2 ? stem : null;
}

export function matchStems(text: string) {
  const stems = text
    .slice(0, MAX_QUESTION)
    .replace(/\d+\s*[:.]\s*\d+([-–]\d+)?/g, " ") // "9:29" is a reference, not a word
    .split(/[^\p{L}\p{M}\p{N}'’‘ʿʾ]+/u)
    .map((w) => (w ? matchStem(w) : null))
    .filter((w): w is string => w !== null);
  return [...new Set(stems)];
}

// One letter missing, extra, changed or two swapped.
function oneMistake(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i);
}

// How alike two stems are: the same, one inside the other ("свин" and
// "свинин"), a typing mistake in a long word.
function alike(a: string, b: string) {
  if (a === b) return 1;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (short.length >= 4 && long.startsWith(short) && long.length - short.length <= 3) return 0.9;
  if (short.length >= 5 && a[0] === b[0] && oneMistake(a, b)) return 0.8;
  return 0;
}

const SURE = 0.7;
const NEAR = 0.34;
const MAX_MAYBE = 3;

export type Index = {
  entries: { slug: string; related: string[]; phrases: string[][]; words: string[] }[];
  exact: Map<string, string>; // a whole wording -> its question
  said: [string, string][]; // "=хочу умереть": these words together, whatever stands around them
  weight: Map<string, number>;
  unknown: number; // weight of a word met in no question
};

// A word met in few questions tells more than one met in many.
export function buildIndex(bank: Phrased[]): Index {
  const entries = bank.map((b) => {
    const phrases = b.phrases.filter((p) => !p.startsWith("=")).map(matchStems).filter((p) => p.length > 0);
    return { slug: b.slug, related: b.related ?? [], phrases, words: [...new Set(phrases.flat())] };
  });
  const count = new Map<string, number>();
  for (const e of entries) for (const w of e.words) count.set(w, (count.get(w) ?? 0) + 1);
  const n = Math.max(entries.length, 1);
  const exact = new Map<string, string>();
  const said: [string, string][] = [];
  for (const b of bank) {
    for (const p of b.phrases) {
      const key = plainKey(p);
      if (p.startsWith("=")) said.push([` ${key} `, b.slug]);
      if (!exact.has(key)) exact.set(key, b.slug);
    }
  }
  return {
    entries,
    exact,
    said,
    weight: new Map([...count].map(([w, c]) => [w, Math.log(1 + n / c)])),
    unknown: 0.6 * Math.log(1 + n),
  };
}

type Scored = { slug: string; score: number; full: boolean; covered: Set<string> };

function scoreAll(index: Index, question: string[]): Scored[] {
  // The words of the bank a word of the question stands for.
  const same = new Map(
    question.map((q) => {
      const near = new Map<string, number>();
      for (const w of index.weight.keys()) {
        const a = alike(q, w);
        if (a > 0) near.set(w, a);
      }
      // A word written exactly is not a mistake for another one.
      if (near.has(q)) for (const [w, a] of near) if (a < 0.9) near.delete(w);
      return [q, near] as const;
    }),
  );
  const weightOf = (q: string) => {
    const near = [...same.get(q)!.keys()].map((w) => index.weight.get(w)!);
    return near.length ? Math.max(...near) : index.unknown;
  };
  const total = question.reduce((sum, q) => sum + weightOf(q), 0);
  return index.entries
    .map((e): Scored => {
      const found = (words: string[]) => {
        let asked = 0; // weight of the question's words found among these
        const met = new Set<string>();
        for (const q of question) {
          let best = 0;
          for (const w of words) {
            const a = same.get(q)!.get(w) ?? 0;
            if (a > 0) met.add(w);
            best = Math.max(best, a);
          }
          asked += best * weightOf(q);
        }
        return { asked: asked / total, met };
      };
      const all = found(e.words);
      let phrase = 0;
      let full = false;
      for (const p of e.phrases) {
        const { asked, met } = found(p);
        if (met.size === 0) continue;
        const whole = p.reduce((sum, w) => sum + index.weight.get(w)!, 0);
        const said = p.filter((w) => met.has(w)).reduce((sum, w) => sum + index.weight.get(w)!, 0) / whole;
        phrase = Math.max(phrase, (2 * asked * said) / (asked + said));
        if (said > 0.99) full = true;
      }
      const covered = new Set(question.filter((q) => e.words.some((w) => same.get(q)!.has(w))));
      return { slug: e.slug, score: 0.65 * phrase + 0.35 * all.asked, full, covered };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}

// "а для женщин?", "а если …", "what about …": the question goes on.
const GOES_ON = /^(а|и|но|and|but|what about)\s/i;
const JOINED = /(^|\s)(и|или|а также|and|or)\s|[?,;].*\S/i;

// "after" — the question answered just before: a short new one that is not
// clear alone, or that goes on with it, is read as its continuation.
export function matchQuestion(index: Index, question: string, after?: string): Match {
  const words = matchStems(question);
  const key = plainKey(question.slice(0, MAX_QUESTION));
  const same = index.exact.get(key) ?? index.said.find(([words]) => ` ${key} `.includes(words))?.[1];
  const none: Match = { answers: same ? [same] : [], maybe: [], rest: same ? [] : words };
  const before = after ? index.entries.find((e) => e.slug === after) : undefined;
  if (words.length === 0) return before && !same && question.trim() ? { ...none, answers: [before.slug] } : none;

  const scored = scoreAll(index, words);
  const decide = (answers: Scored[]): Match => {
    const covered = new Set(answers.flatMap((a) => [...a.covered]));
    const taken = new Set(answers.map((a) => a.slug));
    return {
      answers: answers.map((a) => a.slug),
      maybe: scored
        .filter((s) => !taken.has(s.slug) && s.score >= (answers.length ? 0.5 : NEAR))
        .slice(0, MAX_MAYBE)
        .map((s) => s.slug),
      rest: words.filter((w) => !covered.has(w)),
    };
  };
  const [first, second] = scored;
  if (before && words.length <= 3) {
    const own = scored.find((s) => s.slug === before.slug);
    if (own && (GOES_ON.test(question.trim()) || first === own || !first.full)) return { ...decide([own]), rest: words };
    if (!same && (!first || first.score < NEAR)) return { answers: [before.slug], maybe: [], rest: words };
  }
  if (same) return decide([scored.find((s) => s.slug === same) ?? { slug: same, score: 1, full: true, covered: new Set(words) }]);
  if (!first) return none;
  // Two questions in one: each fully named, by different words.
  if (first.full && first.score < 0.9 && JOINED.test(question.trim())) {
    const other = scored.find((s) => s !== first && s.full && [...s.covered].every((w) => !first.covered.has(w)));
    if (other) return decide([first, other]);
  }
  const lead = first.score - (second?.score ?? 0);
  if ((first.score >= SURE && lead >= 0.04) || (first.full && first.score >= 0.5 && lead >= 0.1)) return decide([first]);
  return decide([]);
}
