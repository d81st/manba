"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { FINDINGS_TAG } from "../finding.constants";
import { checkFindingInput } from "../finding.validation";
import { saveFinding } from "./finding.commands";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type FindingFormState = EditState;

export async function saveFindingAction(id: number | null, _prev: FindingFormState, formData: FormData): Promise<FindingFormState> {
  const session = await requireAdmin();
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {}
  const { input, problems } = checkFindingInput(raw);
  if (!input) return { problems };
  const saved = await saveFinding(id, input, session.login, baseRevision(formData));
  if (saved.conflict || saved.problems.length) return editState(saved);
  updateTag(FINDINGS_TAG);
  if (!id) redirect(`/admin/findings/${saved.id}?saved=1`);
  return editState(saved);
}
