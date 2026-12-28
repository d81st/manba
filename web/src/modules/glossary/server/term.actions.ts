"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";
import { GLOSSARY_TAG } from "../term.constants";
import { checkTermInput } from "../term.validation";
import { deleteDraftTerm, saveTerm } from "./term.commands";

export type TermFormState = EditState;

// The form sends its fields as one JSON value; everything is checked here again.
export async function saveTermAction(
  id: number | null,
  _prev: TermFormState,
  formData: FormData,
): Promise<TermFormState> {
  const session = await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { problems: [{ field: "", code: "invalid" }] };
  }
  const { input, problems } = checkTermInput(raw);
  if (!input || problems.length) return { problems };

  const result = await saveTerm(id, input, session.login, baseRevision(formData));
  if (result.conflict || result.problems.length) return editState(result);
  updateTag(GLOSSARY_TAG);
  if (!id) redirect(`/admin/terms/${result.id}?saved=1`);
  return editState(result);
}

export async function deleteTermAction(id: number): Promise<{ ok: boolean }> {
  const session = await requireAdmin();
  const ok = await deleteDraftTerm(id, session.login);
  if (!ok) return { ok: false };
  updateTag(GLOSSARY_TAG);
  redirect("/admin/terms");
}
