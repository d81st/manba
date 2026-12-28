"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/shared/auth/auth";
import { VIDEOS_TAG } from "../video.constants";
import { checkVideoInput } from "../video.validation";
import { checkLinks } from "./video-links";
import { saveVideo } from "./video.commands";
import { baseRevision, editState, type EditState } from "@/shared/forms/revision";

export type VideoFormState = EditState;

export async function saveVideoAction(id: number | null, _prev: VideoFormState, formData: FormData): Promise<VideoFormState> {
  const session = await requireAdmin();
  let raw: unknown = null;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {}
  const { input, problems } = checkVideoInput(raw);
  if (!input) return { problems };
  const saved = await saveVideo(id, input, session.login, baseRevision(formData));
  if (saved.conflict || saved.problems.length) return editState(saved);
  updateTag(VIDEOS_TAG);
  if (!id) redirect(`/admin/videos/${saved.id}?saved=1`);
  return editState(saved);
}

export type CheckState = { checked?: number; unavailable?: number };

export async function checkLinksAction(): Promise<CheckState> {
  const session = await requireAdmin();
  const result = await checkLinks(session.login);
  updateTag(VIDEOS_TAG);
  return result;
}
