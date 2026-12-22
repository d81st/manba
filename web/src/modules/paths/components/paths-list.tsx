"use client";

import { ArrowRight, CircleCheck, Scale } from "lucide-react";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { getMessages, plural } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/ui/utils";
import { nextStep, passSteps, pathHref, progressStore, readProgress } from "../paths.progress";
import type { PathCard } from "../paths.types";

const messages = getMessages();
const t = messages.paths;

const useProgress = () => readProgress(useSyncExternalStore(progressStore.subscribe, progressStore.raw, () => null));

// The paths as roads with a stop for each step: the passed ones are filled.
export function PathsList({ paths }: { paths: PathCard[] }) {
  const progress = useProgress();
  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2">
        {paths.map((path) => {
          const passed = Math.min(progress[path.slug] ?? 0, path.steps);
          const done = passed === path.steps;
          return (
            <li key={path.slug}>
              <Link
                href={pathHref(path.slug, nextStep(passed, path.steps))}
                className="group/star flex h-full flex-col gap-3 rounded-2xl bg-(--tint)/8 p-5 text-foreground no-underline transition-colors hover:bg-(--tint)/15"
              >
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  {path.hard && <Scale className="size-4 text-(--tint)" aria-hidden />}
                  {plural(path.steps, t.steps)} · {t.minutes.replace("{n}", String(path.minutes))}
                  {path.status !== "published" && <Badge variant="secondary">{messages.admin.statuses[path.status]}</Badge>}
                </span>
                <span className="font-display text-2xl leading-snug font-semibold text-balance group-hover/star:text-(--tint)">{path.title}</span>
                <Road steps={path.steps} passed={passed} />
                <span className="mt-auto flex items-center gap-1.5 text-sm font-medium text-(--tint)">
                  {done && <CircleCheck className="size-4" aria-hidden />}
                  {done ? `${t.done}. ${t.again}` : passed > 0 ? t.goOn.replace("{n}", String(passed + 1)) : t.start}
                  <ArrowRight className="size-4 transition-transform group-hover/star:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {paths.some((p) => progress[p.slug]) && <p className="mt-4 text-xs text-muted-foreground">{t.progressHint}</p>}
    </>
  );
}

function Road({ steps, passed }: { steps: number; passed: number }) {
  return (
    <span aria-hidden className="flex items-center py-1">
      {Array.from({ length: steps }, (_, i) => (
        <span key={i} className={cn("flex items-center", i > 0 && "flex-1")}>
          {i > 0 && <span className={cn("h-0 flex-1 border-t-2", i < passed ? "border-(--tint)" : "border-dashed border-(--tint)/40")} />}
          <span className={cn("size-3.5 rotate-45 rounded-[3px] border-2 border-(--tint)", i < passed ? "bg-(--tint)" : "bg-background")} />
        </span>
      ))}
    </span>
  );
}

// Opening the step after them marks the steps before it as passed.
export function RememberSteps({ slug, passed }: { slug: string; passed: number }) {
  useEffect(() => {
    const progress = readProgress(progressStore.raw());
    const next = passSteps(progress, slug, passed);
    if (next !== progress) progressStore.write(next);
  }, [slug, passed]);
  return null;
}
