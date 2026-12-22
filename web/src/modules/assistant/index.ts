// Public entry of the assistant module («Ассистент по источникам», first phase):
// recognises a question among the prepared ones, or finds fragments and pages
// for its words, and writes no text of its own.
// Database access is in "@/modules/assistant/server".
export * from "./assistant.analysis";
export { ANSWER_SECTIONS, ANSWER_STATUSES } from "./assistant.types";
export type * from "./assistant.types";

export { Answer } from "./components/answer";
export { AnswerGraph } from "./components/answer-graph";
export { AskHero } from "./components/ask-hero";
export { AskForm, Examples, FollowUpForm } from "./components/ask-form";
export { Note, Prepared, SiteReply, SourceCards } from "./components/prepared-answer";
export { askPath, QuestionChips } from "./components/question-chips";
