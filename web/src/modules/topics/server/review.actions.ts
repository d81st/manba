"use server";

import { refresh, updateTag } from "next/cache";
import { SIRA_TAG } from "@/modules/sira";
import { TOPICS_TAG } from "../topic.constants";
import { checkTopicInput } from "../topic.validation";
import { markSpecialistChecked, saveTopic } from "./topic.commands";
import { getTopicForEdit } from "./topic.queries";
import { getTopicReview } from "./review.queries";
import { requireAdmin } from "@/shared/auth/auth";
import { baseRevision, type SaveConflict } from "@/shared/forms/revision";
import { saveReviewCheck, type ReviewDecision } from "./review.commands";

export type ReviewCheckState = { saved?: ReviewDecision; failed?: boolean; conflict?: SaveConflict };

const DECISIONS: ReviewDecision[] = ["check", "uncheck", "note"];
const MAX_NOTE = 2000;

// One item of «Что проверить»: the pressed button sends "decision", the form the remark "note".
export async function saveReviewCheckAction(
  topicId: number,
  item: string,
  _prev: ReviewCheckState,
  formData: FormData,
): Promise<ReviewCheckState> {
  const session = await requireAdmin();
  // "Save mine instead" saves the remark; the mark is set by its own button.
  const decision = formData.has("over") ? "note" : DECISIONS.find((d) => d === formData.get("decision"));
  const note = String(formData.get("note") ?? "")
    .trim()
    .slice(0, MAX_NOTE);
  if (!decision) return { failed: true };
  const result = await saveReviewCheck(
    topicId,
    item,
    decision,
    note,
    session.login,
    baseRevision(formData),
  );
  if (typeof result === "object") return { conflict: result };
  if (result !== "saved") return { failed: true };
  refresh();
  return { saved: decision };
}

export type PublishCheckState = { done?: boolean; failed?: string };

// The author publishes a draft whose readiness the site has confirmed. The
// topic goes through the same checks as the topic form (a hard topic needs
// texts, circumstances and positions); the reader sees «проверено автором».
export async function publishCheckedTopicAction(
  topicId: number,
): Promise<PublishCheckState> {
  const session = await requireAdmin();
  const review = await getTopicReview(topicId);
  if (!review || review.status === "published") return { failed: "notFound" };
  if (!review.readiness.ready) return { failed: "notReady" };
  const topic = await getTopicForEdit(topicId);
  if (!topic) return { failed: "notFound" };
  const { id, ...rest } = topic;
  const { input, problems } = checkTopicInput({
    ...rest,
    status: "published",
    reason: PUBLISH_REASON,
  });
  if (!input || problems.length)
    return { failed: problems[0]?.code ?? "invalid" };
  const saved = await saveTopic(id, input, session.login);
  if (saved.problems.length) return { failed: saved.problems[0].code };
  updateTag(TOPICS_TAG);
  updateTag(SIRA_TAG);
  refresh();
  return { done: true };
}

const PUBLISH_REASON =
  "Опубликовано автором: готовность пройдена (цитаты найдены, есть тексты, обстоятельства, две стороны и примечание о недостающих источниках).";

// The specialist has checked a published topic; the admin records it.
export async function markSpecialistAction(
  topicId: number,
): Promise<PublishCheckState> {
  const session = await requireAdmin();
  const ok = await markSpecialistChecked(topicId, session.login);
  if (!ok) return { failed: "notFound" };
  updateTag(TOPICS_TAG);
  refresh();
  return { done: true };
}
