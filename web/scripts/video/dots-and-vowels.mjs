// The storyboard of the trial video (docs/PLAN.md, 22.12.2026): the published
// topic «Точки и огласовки». Every Arabic quote is checked against the library
// by render.mjs; the Russian lines are the published text of the topic, names
// that stand in the quotes, labels, and working translations ("ru") made by
// Claude with the leave of the author: every scene with one says so on the
// screen. Rules, terms and doubts — docs/TRANSLATION.md.
const IBN_KATHIR = "tafsir_ibn_kathir.0.9";

const story = {
  slug: "dots-and-vowels",
  // "seconds" is the time of a scene on the screen.
  scenes: [
    { kind: "title", seconds: 6 },
    {
      kind: "letters",
      seconds: 13,
      line: "Одно начертание — три буквы",
      note: "Схема: ба, та, са. Их отличают только точки",
      quote: "أول ما أحدثوا النقط على الباء والتاء والثاء",
      ru: "Первое, что ввели, — точки у букв ба, та и са",
      address: IBN_KATHIR,
    },
    { kind: "vowels", seconds: 6.5, line: "Огласовки — знаки кратких гласных", note: "Схема: ба, би, бу" },
    {
      kind: "quote",
      seconds: 15,
      line: "Кто был первым? Ибн Касир приводит два рассказа",
      count: "Рассказ 1",
      quote: "فيقال: إن أول من أمر به عبد الملك بن مروان، فتصدى لذلك الحجاج وهو بواسط، فأمر الحسن البصري ويحيى بن يعمر ففعلا ذلك",
      ru: "Говорят, первым приказал это Абд аль-Малик ибн Марван. За дело взялся аль-Хаджжадж, он был в Васите, и велел аль-Хасану аль-Басри и Яхье ибн Ямару; они это сделали",
      names: [
        ["عبد الملك بن مروان", "Абд аль-Малик ибн Марван"],
        ["الحجاج", "аль-Хаджжадж"],
        ["الحسن البصري", "аль-Хасану аль-Басри"],
        ["يحيى بن يعمر", "Яхье ибн Ямару"],
      ],
      address: IBN_KATHIR,
    },
    {
      kind: "quote",
      seconds: 9,
      line: "Кто был первым? Ибн Касир приводит два рассказа",
      count: "Рассказ 2",
      quote: "ويقال: إن أول من نقط المصحف أبو الأسود الدؤلي",
      ru: "И говорят, первым, кто расставил точки в мусхафе, был Абу аль-Асвад ад-Дуали",
      names: [["أبو الأسود الدؤلي", "Абу аль-Асвад ад-Дуали"]],
      address: IBN_KATHIR,
    },
    {
      kind: "quote",
      seconds: 9,
      line: "Другая книга называет одно имя",
      quote: "أول من نقط المصاحف يحيى بن يعمر",
      ru: "Первым, кто расставил точки в мусхафах, был Яхья ибн Ямар",
      names: [["يحيى بن يعمر", "Яхья ибн Ямар"]],
      address: "masahif_ibn_abi_dawud.444",
    },
    {
      kind: "pair",
      seconds: 14,
      line: "О Хасане — два сообщения",
      quotes: [
        {
          quote: "كره أن تنقط المصاحف بالنحو",
          ru: "Он не одобрял, чтобы мусхафы размечали точками по правилам грамматики",
          address: "masahif_ibn_abi_dawud.445",
        },
        {
          quote: "لا يرى بأسا أن ينقط المصحف بالنحو",
          ru: "Он не видел ничего плохого в том, чтобы мусхаф размечали точками по правилам грамматики",
          address: "masahif_ibn_abi_dawud.460",
        },
      ],
    },
    {
      kind: "quote",
      seconds: 11,
      line: "Шиитский сборник «аль-Кафи»",
      quote: "لا يعجبني أن يكتب القرآن إلا بالسواد كما كتب أول مرة",
      ru: "Мне не нравится, когда Коран пишут не чёрным, как он был написан в первый раз",
      names: [],
      address: "kafi.7.14.8",
    },
    { kind: "sides", seconds: 8, line: "Стороны и степень признания" },
    { kind: "sources", seconds: 7, line: "Какая сторона права, решает читатель", note: "«Манба» не выносит вердикта" },
  ],
};

export default story;
