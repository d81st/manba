// Server side of the phrases module. Import from "@/modules/phrases/server".
import "server-only";

export { getPhrase, listPhraseRecords, listPhrases } from "./phrases.queries";
export { publishPhrases, savePhrase } from "./phrases.commands";
export { publishPhrasesAction, savePhraseAction } from "./phrases.actions";
