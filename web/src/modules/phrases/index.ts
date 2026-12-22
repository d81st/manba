// Public entry of the phrases module («Откуда эта фраза?», migration 122): a
// phrase word for word, a guess at the book, and the whole passage.
// Database access is in "@/modules/phrases/server".
export { originOf, ORIGINS } from "./phrases.types";
export type * from "./phrases.types";

export { PhraseAnswer } from "./components/phrase-answer";
export { phrasePath, PhraseQuestion } from "./components/phrase-question";
export { PhrasesDeck } from "./components/phrases-deck";
