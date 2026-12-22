"""Collects a QuranEnc.com translation (API answers, one JSON per sura) into one
file: address<TAB>text<TAB>footnotes. The words are not changed; a line break
inside a field is written as \\n. See README.md.

python3 -I prepare.py <folder with 1.json … 114.json> <our Arabic: address<TAB>text, or -> <out.tsv>
"""
import json
import re
import sys
import unicodedata


def letters(text):
    """Arabic letters only, spellings that differ between editions made equal."""
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return re.sub("[^ء-ي]", "", text).translate(str.maketrans("", "", "اءىويئؤـ"))


def main(folder, hafs_file, out):
    hafs = {}
    if hafs_file != "-":
        for line in open(hafs_file, encoding="utf-8"):
            address, text = line.rstrip("\n").split("\t")
            hafs[address] = letters(text)
        if len(hafs) != 6236:
            raise SystemExit(f"{hafs_file}: {len(hafs)} ayahs, expected 6236")
    lines, differ = [], []
    for sura in range(1, 115):
        rows = json.load(open(f"{folder}/{sura}.json", encoding="utf-8"))["result"]
        for number, row in enumerate(rows, 1):
            address = f"quran.{sura}.{number}"
            if (row["sura"], row["aya"]) != (str(sura), str(number)):
                raise SystemExit(f"{address}: the answer has {row['sura']}:{row['aya']}")
            text, notes = row["translation"], row["footnotes"] or ""
            if not text.strip() or re.search(r"[\t\\\r]", text + notes):
                raise SystemExit(f"{address}: an empty text or a character the file cannot hold")
            if hafs and hafs[address] != letters(row["arabic_text"]):
                differ.append(address)
            lines.append("\t".join([address, text.replace("\n", "\\n"), notes.replace("\n", "\\n")]))
    if len(lines) != 6236:
        raise SystemExit(f"{len(lines)} ayahs, expected 6236")
    open(out, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print(out, len(lines), "ayahs; Arabic letters differ from ours:", len(differ), differ[:20])


main(*sys.argv[1:])
