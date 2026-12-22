// How far a reader has gone on each path, kept in this browser only.
import { localStore, readRecord } from "@/shared/local-store";

export type Progress = Record<string, number>; // slug -> steps passed

export const progressStore = localStore("manba:paths");

export const readProgress = (raw: string | null): Progress => readRecord(raw, (v): v is number => Number.isInteger(v) && (v as number) > 0);

// Going back to an earlier step takes nothing away.
export const passSteps = (progress: Progress, slug: string, steps: number): Progress =>
  steps > (progress[slug] ?? 0) ? { ...progress, [slug]: steps } : progress;

// Where to go on from: the first step not passed; the beginning, once all are.
export const nextStep = (passed: number, steps: number) => (passed >= steps ? 1 : passed + 1);

export const pathHref = (slug: string, step?: number | "done") => `/paths/${slug}${step ? `?step=${step}` : ""}`;

const WORDS_PER_MINUTE = 180;
export const minutesOf = (words: number) => Math.max(1, Math.round(words / WORDS_PER_MINUTE));
