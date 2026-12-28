"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { HISTORY_TAG } from "../history.constants";
import { saveHistoryEvent } from "./history.commands";
import { checkHistoryEventInput } from "../history.validation";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type HistoryFormState = EditState;

// The form sends its fields as one JSON value; everything is checked here again.
export async function saveHistoryAction(id: number | null, _prev: HistoryFormState, formData: FormData): Promise<HistoryFormState> {
  const session = await requireAdmin();
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {}
  const { input, problems } = checkHistoryEventInput(raw);
  if (!input) return { problems };
  const saved = await saveHistoryEvent(id, input, session.login, baseRevision(formData));
  if (saved.conflict || saved.problems.length) return editState(saved);
  updateTag(HISTORY_TAG);
  if (!id) redirect(`/admin/history/${saved.id}?saved=1`);
  return editState(saved);
}
