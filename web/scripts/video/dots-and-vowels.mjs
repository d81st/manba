// The storyboard of the trial video (docs/PLAN.md, 22.12.2026): the published
// topic «Точки и огласовки». Every Arabic quote is checked against the library
// by render.mjs; the Russian lines are the published text of the topic, names
// that stand in the quotes, and labels. There is no Russian translation of
// these texts on the site, so there is none here.
const IBN_KATHIR = "tafsir_ibn_kathir.0.9";

const story = {
  slug: "dots-and-vowels",
  // "seconds" is the time of a scene on the screen.
  scenes: [
    { kind: "title", seconds: 6 },
    {
      kind: "letters",
      seconds: 11,
      line: "Одно начертание — три буквы",
      note: "Схема: ба, та, са. Их отличают только точки",
      quote: "أول ما أحدثوا النقط على الباء والتاء والثاء",
      address: IBN_KATHIR,
    },
    { kind: "vowels", seconds: 6.5, line: "Огласовки — знаки кратких гласных", note: "Схема: ба, би, бу" },
    {
      kind: "quote",
      seconds: 11,
      line: "Кто был первым? Ибн Касир приводит два рассказа",
      count: "Рассказ 1",
      quote: "إن أول من أمر به عبد الملك بن مروان، فتصدى لذلك الحجاج وهو بواسط، فأمر الحسن البصري ويحيى بن يعمر ففعلا ذلك",
      names: [
        ["عبد الملك بن مروان", "Абд аль-Малик ибн Марван"],
        ["الحجاج", "аль-Хаджжадж"],
        ["الحسن البصري", "аль-Хасан аль-Басри"],
        ["يحيى بن يعمر", "Яхья ибн Ямар"],
      ],
      address: IBN_KATHIR,
    },
    {
      kind: "quote",
      seconds: 7.5,
      line: "Кто был первым? Ибн Касир приводит два рассказа",
      count: "Рассказ 2",
      quote: "إن أول من نقط المصحف أبو الأسود الدؤلي",
      names: [["أبو الأسود الدؤلي", "Абу аль-Асвад ад-Дуали"]],
      address: IBN_KATHIR,
    },
    {
      kind: "quote",
      seconds: 7.5,
      line: "Другая книга называет одно имя",
      quote: "أول من نقط المصاحف يحيى بن يعمر",
      names: [["يحيى بن يعمر", "Яхья ибн Ямар"]],
      address: "masahif_ibn_abi_dawud.444",
    },
    {
      kind: "pair",
      seconds: 10,
      line: "О Хасане — два сообщения",
      quotes: [
        { quote: "كره أن تنقط المصاحف بالنحو", address: "masahif_ibn_abi_dawud.445" },
        { quote: "لا يرى بأسا أن ينقط المصحف بالنحو", address: "masahif_ibn_abi_dawud.460" },
      ],
    },
    {
      kind: "quote",
      seconds: 9,
      line: "Шиитский сборник «аль-Кафи»",
      quote: "لا يعجبني أن يكتب القرآن إلا بالسواد كما كتب أول مرة",
      names: [],
      address: "kafi.7.14.8",
    },
    { kind: "sides", seconds: 8, line: "Стороны и степень признания" },
    { kind: "sources", seconds: 7, line: "Какая сторона права, решает читатель", note: "«Манба» не выносит вердикта" },
  ],
};

export default story;
