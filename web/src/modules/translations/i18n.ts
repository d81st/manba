// Whose translation a reader sees: a published one with its translator, or the
// project's own working one. Written the same way everywhere on the site.
export const translationsRu = {
  translations: {
    title: "Чьи это переводы",
    intro:
      "Над каждым переводом на сайте стоит метка. Она говорит, кто перевёл текст: известный переводчик или издательство — либо это рабочий перевод, сделанный для сайта. Опора всегда — арабский текст.",
    published: "Изданный перевод",
    publishedHint: "Перевод взят из издания или с сайта издателя без изменений. Нажмите, чтобы увидеть, кто его сделал.",
    publishedAbout: "Их сделали переводчик или центр переводов, чьё имя стоит в метке. Сайт показывает их без изменений.",
    working: "Рабочий перевод",
    unchecked: "специалистом не проверен",
    workingHint: "Готового перевода с правами на него нет, поэтому текст переведён для этого сайта. Специалист перевод не проверял.",
    workingAbout:
      "Там, где готового перевода с разрешением нет, текст переведён для этого сайта. Специалист эти переводы не проверял: в них могут быть ошибки. Слова в квадратных скобках добавлены для ясности. Коран так не переводится: для него берутся только изданные переводы.",
    ofQuotes: "Перевод цитат",
    sideBySide: "Цитаты рядом: по-арабски, по-русски, по-английски",
    by: "перевод: {name}",
    synodal: "Синодальный, 1876",
    languages: { ru: "на русский", en: "на английский" },
    texts: { one: "текст", few: "текста", many: "текстов" },
    quotes: { ru: "Цитаты в темах, на русский", en: "Цитаты в темах, на английский" },
    license: "Права",
    source: "Источник",
    empty: "Переводы появятся здесь после загрузки.",
  },
};

export const translationsEn: typeof translationsRu = {
  translations: {
    title: "Whose translations these are",
    intro:
      "Every translation on the site has a label. It says who translated the text: a known translator or publisher, or whether it is a working translation made for the site. The Arabic text is always what counts.",
    published: "Published translation",
    publishedHint: "Taken from an edition or the publisher's site without changes. Press to see who made it.",
    publishedAbout: "Made by the translator or the translation centre named in the label. The site shows them without changes.",
    working: "Working translation",
    unchecked: "not checked by a specialist",
    workingHint: "There is no published translation with the rights to use, so this text was translated for this site. No specialist has checked it.",
    workingAbout:
      "Where there is no published translation with permission, the text was translated for this site. No specialist has checked these translations: they may contain mistakes. Words in square brackets are added for clarity. The Quran is never translated this way: only published translations are used.",
    ofQuotes: "Translation of the quotations",
    sideBySide: "Quotations side by side: Arabic, Russian, English",
    by: "translation: {name}",
    synodal: "Russian Synodal, 1876",
    languages: { ru: "into Russian", en: "into English" },
    texts: { one: "text", few: "texts", many: "texts" },
    quotes: { ru: "Quotations in topics, into Russian", en: "Quotations in topics, into English" },
    license: "Rights",
    source: "Source",
    empty: "The translations will appear here once loaded.",
  },
};
