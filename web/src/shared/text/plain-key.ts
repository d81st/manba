// Search form of a text of another religion (Hebrew, Greek, Russian): lower
// case, no vowel points, accents or cantillation; letters, digits and single
// spaces. No imports: the import script loads it under plain Node.
export function plainKey(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// The same for an English text, which writes ayn, hamza and the apostrophe in
// several ways: "Shuʿayb", "Shu‘ayb" and "Shu'ayb" are one word.
export function latinKey(text: string) {
  return plainKey(text.replace(/[ʿʾʼ‘’'`]/g, ""));
}
