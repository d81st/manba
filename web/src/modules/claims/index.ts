// Public entry of the claims module («Правда ли, что…», migration 121): what
// people say about Islam, a guess where it stands, and the texts themselves.
// Database access is in "@/modules/claims/server".
export { VERDICTS } from "./claims.types";
export type * from "./claims.types";

export { ClaimAnswer } from "./components/claim-answer";
export { claimPath, ClaimQuestion } from "./components/claim-question";
export { ClaimsDeck, ClaimScore, ForgetGuesses, RememberGuess } from "./components/claims-deck";
