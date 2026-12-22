# Переводы Корана с QuranEnc.com: русские и английские

Два русских и три английских перевода для чтения рядом с арабским текстом (просьба автора 22.12.2026: не ограничиваться одним переводом). Это не первоисточник: опора — арабский текст (Хафс от Асима).

| Файл | Что | Версия | Страница |
| --- | --- | --- | --- |
| `russian_rwwad.tsv` | Центр «Рувад» (Rowwad Translation Center) вместе с обществом призыва в Рабве, обществом исламского содержания на языках и IslamHouse.com | 1.0.1, 29.03.2026 | [russian_rwwad](https://quranenc.com/en/browse/russian_rwwad) |
| `russian_aboadel.tsv` | Абу Адель | 1.0.0, 14.02.2026 | [russian_aboadel](https://quranenc.com/en/browse/russian_aboadel) |
| `english_rwwad.tsv` | Rowwad Translation Center (тот же центр «Рувад») | 1.0.22, 09.12.2026 | [english_rwwad](https://quranenc.com/en/browse/english_rwwad) |
| `english_saheeh.tsv` | Noor International Center (ключ на сайте — `saheeh`) | 1.1.2, 24.06.2025 | [english_saheeh](https://quranenc.com/en/browse/english_saheeh) |
| `english_yacob.tsv` | Abdullah Hasan Yaqoub; у него самые подробные примечания, больше самого перевода | 1.0.2, 20.12.2026 | [english_yacob](https://quranenc.com/en/browse/english_yacob) |

Загружены 22.12.2026 через открытый API сайта. Строка файла: «адрес, текст, примечания» через табуляцию; перенос строки внутри записан как `\n`. В каждом файле 6236 аятов. Басмалы перед сурами в этих переводах нет.

## Условия (прочитаны на сайте 22.12.2026)

«Contents of the translations can be downloaded and re-published, with the following terms and conditions: No modification, addition, or deletion of the content. Clearly referring to the publisher and the source (QuranEnc.com). Mentioning the version number when re-publishing the translation. Notifying the source (QuranEnc.com) of any note on the translation. Updating the translation according to the latest version issued from the source (QuranEnc.com). Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.»

Поэтому:

- **Слова не меняются совсем**, даже явные описки. Номер в начале строки у Абу Аделя тоже остаётся: местами он объединяет аяты («32, 33. …»), и этот текст стоит под каждым из них.
- Источник и версия указаны под текстом суры и в поиске.
- Новая версия загружается рядом, под своим id (`quran.ru.rwwad-1-0-2`), прежняя снимается с показа. Выбор читателя при этом сохраняется. Проверять версии: `https://quranenc.com/en`.

## Разметка

В базе скобки со вставками переводчика отмечены как «добавленные слова» (`{(где)}`), примечание стоит у своего номера (`[4][[[4] …]]`). Делает это `markTranslation` при загрузке, она же проверяет, что без разметки получается ровно исходный текст; иначе загрузка останавливается.

Поиск: у английских переводов ищутся только слова самого перевода, без примечаний; айн, хамза и апостроф не учитываются («Shuʿayb» = «Shu'ayb»). У русских в поиск входят и слова примечаний.

## Английские, которые не загружены

- **Hilali and Khan (1.1.3).** Примечания переводчиков — уже не перевод, а призыв: в примечании к 2:190 джихад назван обязанностью каждого мусульманина, а уклоняющийся — лицемером. Убрать примечания нельзя: условия сайта запрещают сокращать. Показывать так, без контекста и других мнений, запрещает `CLAUDE.md` («Сложные темы»). Решает автор.
- **Waleed Bleyhesh Al-Amri (1.0.3).** Не закончен («in progress»): например, у суры 112 текст пустой.

## Замечания к изданию (у нас не исправлены)

- «Рувад» 18:77 — лишняя точка на новой строке в конце; 50:14 — в тексте номер [65], а у примечания [68].
- Абу Адель 3:19, 12:21, 17:67, 22:47 — скобка открыта одна, закрыта другая; 69:2 — номер примечания «1» без скобок и без самого примечания.

## Как собрать заново

```bash
# https://quranenc.com/api/v1/translation/sura/<ключ>/<1…114> → $D/<сура>.json
# наш арабский текст (адрес<TAB>текст, 6236 строк) — для сверки нумерации; без сверки «-»
python3 -I prepare.py "$D" hafs.tsv russian_rwwad.tsv
```

22.12.2026: у всех 6236 аятов арабский текст рядом с переводом совпал по буквам с нашим (Tanzil, Хафс), значит нумерация та же.
