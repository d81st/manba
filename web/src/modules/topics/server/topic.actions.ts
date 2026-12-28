"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { TOPICS_TAG } from "../topic.constants";
import { checkTopicInput } from "../topic.validation";
import { deleteDraftTopic, saveTopic, saveTopicEvents, saveTopicPlaces } from "./topic.commands";
import { SIRA_TAG } from "@/modules/sira";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type TopicFormState = EditState;

// The form sends its fields as one JSON value; everything is checked here again.
export async function saveTopicAction(
  id: number | null,
  _prev: TopicFormState,
  formData: FormData,
): Promise<TopicFormState> {
  const session = await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { problems: [{ field: "", code: "invalid" }] };
  }
  const { input, problems } = checkTopicInput(raw);
  if (!input || problems.length) return { problems };

  const result = await saveTopic(id, input, session.login, baseRevision(formData));
  if (result.conflict || result.problems.length) return editState(result);
  updateTag(TOPICS_TAG);
  // The timeline of the sira counts the published topics of each event.
  updateTag(SIRA_TAG);
  if (!id) redirect(`/admin/topics/${result.id}?saved=1`);
  return editState(result);
}

export async function deleteTopicAction(id: number): Promise<{ ok: boolean }> {
  const session = await requireAdmin();
  const ok = await deleteDraftTopic(id, session.login);
  if (!ok) return { ok: false };
  updateTag(TOPICS_TAG);
  redirect("/admin/topics");
}

export type TopicChecklistState = Partial<EditState> & { failed?: boolean };
export type TopicEventsState = TopicChecklistState;

// The events of the Prophet's life a topic is about: the ticked boxes "event".
export async function saveTopicEventsAction(topicId: number, _prev: TopicEventsState, formData: FormData): Promise<TopicEventsState> {
  const session = await requireAdmin();
  const ids = formData
    .getAll("item")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);
  const result = await saveTopicEvents(topicId, [...new Set(ids)], session.login, baseRevision(formData));
  if (!result) return { failed: true };
  if (result.conflict) return editState(result);
  updateTag(TOPICS_TAG);
  updateTag(SIRA_TAG);
  return editState(result);
}

// The places a topic names: the ticked boxes "item".
export async function saveTopicPlacesAction(topicId: number, _prev: TopicChecklistState, formData: FormData): Promise<TopicChecklistState> {
  const session = await requireAdmin();
  const ids = formData
    .getAll("item")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);
  const result = await saveTopicPlaces(topicId, [...new Set(ids)], session.login, baseRevision(formData));
  if (!result) return { failed: true };
  if (result.conflict) return editState(result);
  updateTag(TOPICS_TAG);
  return editState(result);
}
