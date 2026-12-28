"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { baseRevision } from "@/shared/forms/revision";
import { checkPhraseInput } from "../phrases.validation";
import { publishPhrases, savePhrase } from "./phrases.commands";

const PAGE = "/admin/phrases";
const idOf = (formData: FormData) => {
  const id = Number(formData.get("id") ?? 0);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Plain forms without scripts: the result is shown by the address (?error=…).
export async function savePhraseAction(formData: FormData) {
  const session = await requireAdmin();
  const text = (name: string) => String(formData.get(name) ?? "");
  const id = idOf(formData);
  const { input, problem } = checkPhraseInput({
    slug: text("slug"),
    address: text("address"),
    excerpt: text("excerpt"),
    near: text("near"),
    note: text("note"),
    noteEn: text("noteEn"),
    status: text("status"),
    hard: formData.get("hard") === "on",
  });
  const failed = problem ?? (await savePhrase(id, input, session.login, baseRevision(formData))).problem;
  if (failed) redirect(`${PAGE}?error=${failed}`);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1#${input.slug}`);
}

export async function publishPhrasesAction(formData: FormData) {
  const session = await requireAdmin();
  const id = idOf(formData);
  if (!id && formData.get("all") !== "1") redirect(`${PAGE}?error=invalid`);
  await publishPhrases(id, session.login);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1`);
}
