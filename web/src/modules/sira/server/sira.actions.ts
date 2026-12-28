"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { SIRA_TAG } from "../sira.constants";
import { saveEvent, savePerson, savePlace } from "./sira.commands";
import { checkEventInput, checkPersonInput, checkPlaceInput } from "../sira.validation";
import { baseRevision, editState, type EditState, type SaveOutcome } from "@/shared/forms/revision";

export type SiraFormState = EditState;

// The forms send their fields as one JSON value; everything is checked here again.
function payload(formData: FormData): unknown {
  try {
    return JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return null;
  }
}

async function finish(id: number | null, saved: SaveOutcome, path: string): Promise<SiraFormState> {
  if (saved.conflict || saved.problems.length) return editState(saved);
  updateTag(SIRA_TAG);
  if (!id) redirect(`/admin/sira/${path}/${saved.id}?saved=1`);
  return editState(saved);
}

export async function saveEventAction(id: number | null, _prev: SiraFormState, formData: FormData): Promise<SiraFormState> {
  const session = await requireAdmin();
  const { input, problems } = checkEventInput(payload(formData));
  if (!input) return { problems };
  return finish(id, await saveEvent(id, input, session.login, baseRevision(formData)), "events");
}

export async function savePersonAction(id: number | null, _prev: SiraFormState, formData: FormData): Promise<SiraFormState> {
  const session = await requireAdmin();
  const { input, problems } = checkPersonInput(payload(formData));
  if (!input) return { problems };
  return finish(id, await savePerson(id, input, session.login, baseRevision(formData)), "people");
}

export async function savePlaceAction(id: number | null, _prev: SiraFormState, formData: FormData): Promise<SiraFormState> {
  const session = await requireAdmin();
  const { input, problems } = checkPlaceInput(payload(formData));
  if (!input) return { problems };
  return finish(id, await savePlace(id, input, session.login, baseRevision(formData)), "places");
}
