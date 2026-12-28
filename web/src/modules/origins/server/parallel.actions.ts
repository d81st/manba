"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { PARALLELS_TAG } from "../parallel.constants";
import { saveParallel } from "./parallel.commands";
import { checkParallelInput } from "../parallel.validation";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type ParallelFormState = EditState;

// The form sends its fields as one JSON value; everything is checked here again.
export async function saveParallelAction(id: number | null, _prev: ParallelFormState, formData: FormData): Promise<ParallelFormState> {
  const session = await requireAdmin();
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {}
  const { input, problems } = checkParallelInput(raw);
  if (!input) return { problems };
  const saved = await saveParallel(id, input, session.login, baseRevision(formData));
  if (saved.conflict || saved.problems.length) return editState(saved);
  updateTag(PARALLELS_TAG);
  if (!id) redirect(`/admin/origins/${saved.id}?saved=1`);
  return editState(saved);
}
