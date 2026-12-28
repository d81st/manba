"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/shared/auth/auth";
import { TOPICS_TAG } from "../topic.constants";
import { checkSideInput } from "../topic.validation";
import { saveSide } from "./side.commands";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type SideFormState = EditState;

export async function saveSideAction(id: number | null, _prev: SideFormState, formData: FormData): Promise<SideFormState> {
  const session = await requireAdmin();
  const { input, problems } = checkSideInput({
    slug: formData.get("slug"),
    title: formData.get("title"),
    position: formData.get("position"),
  });
  if (!input) return { problems };
  const saved = await saveSide(id, input, session.login, baseRevision(formData));
  if (saved.conflict || saved.problems.length) return editState(saved);
  // Side names appear on published topic pages.
  updateTag(TOPICS_TAG);
  return editState(saved);
}
