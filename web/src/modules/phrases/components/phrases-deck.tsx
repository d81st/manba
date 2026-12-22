"use client";

import { GuessDeck } from "@/shared/guess/guess-deck";
import { getMessages } from "@/shared/i18n";
import type { PhraseLink } from "../phrases.types";
import { phrasePath, PhraseQuestion } from "./phrase-question";

const t = getMessages().phrases;

export function PhrasesDeck({ phrases }: { phrases: PhraseLink[] }) {
  return (
    <GuessDeck game="phrases" title={t.all} path={phrasePath} numbers items={phrases.map((p) => ({ slug: p.slug, label: p.phrase }))}>
      {(item) => <PhraseQuestion phrase={phrases.find((p) => p.slug === item.slug)!} />}
    </GuessDeck>
  );
}
