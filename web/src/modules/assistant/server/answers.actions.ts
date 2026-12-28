"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { baseRevision } from "@/shared/forms/revision";
import { checkAnswerInput } from "../assistant.validation";
import { publishAnswers, saveAnswer } from "./answers.commands";

const PAGE = "/admin/assistant/answers";
const idOf = (formData: FormData) => {
  const id = Number(formData.get("id") ?? 0);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Plain forms without scripts: the result is shown by the address (?error=…).
export async function saveAnswerAction(formData: FormData) {
  const session = await requireAdmin();
  const text = (name: string) => String(formData.get(name) ?? "");
  const id = idOf(formData);
  const { input, problem } = checkAnswerInput({
    slug: text("slug"),
    question: text("question"),
    questionEn: text("questionEn"),
    phrasings: text("phrasings"),
    related: text("related"),
    topic: text("topic"),
    status: text("status"),
    direct: text("direct"),
    limits: text("limits"),
    context: text("context"),
    hard: formData.get("hard") === "on",
  });
  const failed = problem ?? (await saveAnswer(id, input, session.login, baseRevision(formData))).problem;
  if (failed) redirect(`${PAGE}?error=${failed}`);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1#${input.slug}`);
}

export async function publishAnswersAction(formData: FormData) {
  const session = await requireAdmin();
  const id = idOf(formData);
  if (!id && formData.get("all") !== "1") redirect(`${PAGE}?error=invalid`);
  await publishAnswers(id, session.login);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1`);
}
