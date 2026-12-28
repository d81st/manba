"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { baseRevision } from "@/shared/forms/revision";
import { checkClaimInput } from "../claims.validation";
import { publishClaims, saveClaim } from "./claims.commands";

const PAGE = "/admin/claims";
const idOf = (formData: FormData) => {
  const id = Number(formData.get("id") ?? 0);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// Plain forms without scripts: the result is shown by the address (?error=…).
export async function saveClaimAction(formData: FormData) {
  const session = await requireAdmin();
  const text = (name: string) => String(formData.get(name) ?? "");
  const id = idOf(formData);
  const { input, problem } = checkClaimInput({
    slug: text("slug"),
    claim: text("claim"),
    claimEn: text("claimEn"),
    verdict: text("verdict"),
    note: text("note"),
    noteEn: text("noteEn"),
    searched: text("searched"),
    topic: text("topic"),
    status: text("status"),
    direct: text("direct"),
    limits: text("limits"),
    context: text("context"),
    hard: formData.get("hard") === "on",
  });
  const failed = problem ?? (await saveClaim(id, input, session.login, baseRevision(formData))).problem;
  if (failed) redirect(`${PAGE}?error=${failed}`);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1#${input.slug}`);
}

export async function publishClaimsAction(formData: FormData) {
  const session = await requireAdmin();
  const id = idOf(formData);
  if (!id && formData.get("all") !== "1") redirect(`${PAGE}?error=invalid`);
  await publishClaims(id, session.login);
  revalidatePath("/", "layout");
  redirect(`${PAGE}?saved=1`);
}
