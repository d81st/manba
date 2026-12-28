import type { InputProblem } from "./input";

// Two people (or two tabs) may open one record. The form sends back the
// revision it was opened with; if the record was saved since, nothing is
// written and the form says who saved it and when (revision.server.ts).
export type SaveConflict = { by: string; at: string; revision: string };

// What saving returns to a form of the admin panel.
export type EditState = { problems: InputProblem[]; saved?: boolean; revision?: string; conflict?: SaveConflict };
export type SaveOutcome = { id?: number; problems: InputProblem[]; revision?: string; conflict?: SaveConflict };

// The revision sent by the form. "over" comes from the button "save mine over
// it" and names the very version the person was told about, no later one.
export function baseRevision(formData: FormData): string {
  const over = formData.get("over");
  return String((typeof over === "string" && over) || (formData.get("revision") ?? ""));
}

// The state for the form after an unsuccessful or a successful save.
export function editState(saved: SaveOutcome): EditState {
  if (saved.conflict) return { problems: [], conflict: saved.conflict };
  if (saved.problems.length) return { problems: saved.problems };
  return { problems: [], saved: true, revision: saved.revision };
}
