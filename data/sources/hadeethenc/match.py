"""Finds which of our hadiths each HadeethEnc translation is a translation of,
by the Arabic text the encyclopedia prints beside it. See README.md.

python3 -I match.py <entries.tsv: id, takhrij, Arabic, Russian> <ours.tsv: address, Arabic> <out.tsv>

A pair is kept only when all of these hold:
  - the entry names our collection as its source;
  - the companion the entry names stands in our chain right before the text;
  - the words agree in order, both ways, for at least MIN of the longer count;
  - neither text has a run of more than RUN words the other lacks;
  - no negation is among the words that differ.
Closing remarks of the compiler are left out of the comparison.
Out: address, entry id, share of words in common (0.90-1.00).
"""
import collections
import difflib
import re
import sys
import unicodedata

MIN, RUN = 0.9, 4
BOOKS = {
    "bukhari": "البخاري|متفق عليه", "muslim": "مسلم|متفق عليه", "abu_dawud": "أبو ?داود", "tirmidhi": "الترمذي",
    "nasai": "النسائي", "ibn_majah": "ابن ماج", "ahmad": "أحمد", "mustadrak": "الحاكم",
}
HONORIFICS = re.compile(
    r"\b(صلي الله عليه( و)?( ?اله)?( و?صحبه)?( و)?( ?سلم)?( تسليما)?|رضي الله (تعالي )?عن(ه|ها|هما|هم|هن)"
    r"|عليه(ما|م)? السلام|عز وجل|تبارك وتعالي|سبحانه وتعالي|جل وعلا|تعالي|رحمه الله)\b")
SPEECH = {"قال", "قالت", "قالا", "قالوا", "يقول", "تقول", "انه", "انها", "انهما", "ان", "عن", "سمعت", "سمع", "مرفوعا", "NBY", "حدثنا", "حدثني", "اخبرنا", "اخبرني", "اخبره"}
NEGATION = {"لا", "لم", "لن", "ليس", "ليست", "غير", "الا", "ما", "فلا", "ولا", "بلا"}
WEAK = {"عبد", "الله", "ام", "المومنين", "رجل", "ابيه", "الرحمن", "بن", "ابن", "ابو"}


def plain(text):
    text = "".join(c for c in unicodedata.normalize("NFKC", text) if not unicodedata.combining(c)).replace("ـ", "")
    text = re.sub("[أإآٱ]", "ا", text).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي").replace("ء", "")
    text = re.sub(r"\s+", " ", re.sub("[^ا-ي ]", " ", text)).strip()
    text = re.sub(r"\s+", " ", HONORIFICS.sub(" ", text)).strip()
    return re.sub(r"\b([وفبل]?)(رسول الله|ا?لنبي|نبي الله)\b", r"\1NBY", text)


def bare(word):
    word = re.sub("^[وف](?=...)", "", word)
    return "ابو" if word in ("ابي", "ابا") else "ابن" if word == "بن" else word


def names(tokens):
    """Name features: a patronymic keeps its "son of", a kunya its "father of"."""
    out = set()
    for i, word in enumerate(tokens):
        if word in WEAK or word in SPEECH or len(word) < 3:
            continue
        before = tokens[i - 1] if i else ""
        out.add(f"{before} {word}" if before in ("ابن", "ابو", "ام", "عبد") else word)
    return out


def split_entry(text):
    """The companions named at the start, and the words after them."""
    raw = plain(text).split()
    if not raw or raw[0] not in ("عن", "وعن"):
        return None
    end = next((i for i, w in enumerate(raw[1:], 1) if bare(w) in SPEECH), None)
    # "عن أنس رضي الله عنه: كان …": the honorific, already gone, ended the name.
    mark = re.search(r"رضي الله|رضى الله|:", re.sub(r"[\u064b-\u065f\u0670]", "", unicodedata.normalize("NFKC", text)))
    if mark:
        head = len(plain(unicodedata.normalize("NFKC", re.sub(r"[\u064b-\u065f\u0670]", "", unicodedata.normalize("NFKC", text)))[: mark.start()]).split())
        end = min(end, head) if end else head
    if not end or end > 16:
        return None
    people, part = [], []
    for word in raw[1:end]:
        if word.startswith("و") and len(word) > 3 and part and part[-1] not in ("بن", "ابن", "ابي"):
            people.append(part)
            part = []
        part.append(bare(word))
    people.append(part)
    return [names(p) for p in people if names(p)], [bare(w) for w in raw[end:]]


def strip_speech(tokens):
    i = 0
    while i < len(tokens) and tokens[i] in SPEECH:
        i += 1
    return tokens[i:]


def compare(people, body, ours):
    """Share of common words, or None when one of the rules fails."""
    blocks = [b for b in difflib.SequenceMatcher(None, body, ours, autojunk=False).get_matching_blocks() if b.size]
    anchor = next((b for b in blocks if b.size >= min(3, len(body))), None)
    if anchor is None:
        return None
    blocks = [b for b in blocks if b.b >= anchor.b]
    # Where the companion stands: the last place before the text with a name of the entry.
    chain = ours[: anchor.b]
    for person in people:
        if not any(names(chain[max(0, i - 2): i + 1]) & person for i in range(max(0, len(chain) - 12), len(chain))):
            return None
    last = max(i for i in range(max(0, len(chain) - 12), len(chain))
               if any(names(chain[max(0, i - 2): i + 1]) & p for p in people))
    full = set().union(*people)
    lead = [w for w in chain[last + 1:] if w not in SPEECH and w not in WEAK and not any(w in n.split() for n in full)]
    skipped, extra = [body[: anchor.a]], [lead]
    x, y = anchor.a, anchor.b
    for b in blocks:
        skipped.append(body[x: b.a])
        extra.append(ours[y: b.b])
        x, y = b.a + b.size, b.b + b.size
    skipped.append(body[x:])
    extra.append(ours[y:])
    skipped = [[w for w in run if w not in SPEECH] for run in skipped]
    extra = [[w for w in run if w not in SPEECH] for run in extra]
    if max(map(len, skipped)) > RUN or max(map(len, extra)) > RUN:
        return None
    if NEGATION & {w for run in skipped + extra for w in run}:
        return None
    common = sum(1 for b in blocks for w in body[b.a: b.a + b.size] if w not in SPEECH)
    share = common / max(common + sum(map(len, skipped)), common + sum(map(len, extra)), 1)
    return share if common >= 3 and share >= MIN else None


# Where the compiler's own remarks after a hadith begin (at-Tirmidhi's grading above all).
REMARKS = re.compile(r"\b(قال ابو عيسي|و?في الباب عن|و?هذا حديث (حسن|صحيح|غريب)|قال ابو داود|قال ابو عبد الرحمن|قال ابو عبد الله|في الزوايد)\b")


def hadith_words(text):
    """Our text without the compiler's closing remarks; whole when another chain follows them."""
    text = plain(text)
    found = REMARKS.search(text)
    if found and found.start() > 40 and not re.search(r"\b(حدثنا|اخبرنا|حدثني)\b", text[found.start():]):
        text = text[: found.start()]
    return [bare(w) for w in text.split()]


def main(entries_file, ours_file, out_file):
    ours = collections.defaultdict(dict)
    for line in open(ours_file, encoding="utf-8"):
        address, text = line.rstrip("\n").split("\t")
        ours[address.split(".")[0]][address] = hadith_words(text.replace("\\n", " "))
    index = {}
    for work, texts in ours.items():
        found = index[work] = collections.defaultdict(set)
        for address, tokens in texts.items():
            for k in range(len(tokens) - 1):
                found[tuple(tokens[k: k + 2])].add(address)
    best, entries, unnamed = {}, 0, 0
    for line in open(entries_file, encoding="utf-8"):
        entry, takhrij, arabic, _ = line.rstrip("\n").split("\t")
        entries += 1
        parts = split_entry(arabic.replace("\\n", " "))
        if not parts or not parts[0]:
            unnamed += 1
            continue
        people, body = parts[0], strip_speech(parts[1])
        for work, pattern in BOOKS.items():
            if not re.search(pattern, takhrij):
                continue
            count = collections.Counter()
            for k in range(len(body) - 1):
                hits = index[work].get(tuple(body[k: k + 2]), ())
                if len(hits) <= 1500:
                    count.update(hits)
            for address, _ in count.most_common(25):
                share = compare(people, body, ours[work][address])
                if share and share > best.get(address, ("", 0))[1]:
                    best[address] = (entry, share)
    order = lambda a: (a.split(".")[0], *map(int, a.split(".")[1:]))
    with open(out_file, "w", encoding="utf-8") as out:
        for address in sorted(best, key=order):
            out.write(f"{address}\t{best[address][0]}\t{best[address][1]:.2f}\n")
    print(f"{entries} entries, {unnamed} without a companion at the start; {len(best)} of our hadiths, {len({e for e, _ in best.values()})} entries used")
    print(collections.Counter(a.split(".")[0] for a in best))


main(*sys.argv[1:])
