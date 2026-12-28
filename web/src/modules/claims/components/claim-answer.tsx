import { ArrowRight, CircleCheck, Scale } from "lucide-react";
import Link from "next/link";
import { Note, SourceCards } from "@/modules/assistant";
import { getMessages } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import type { Claim, Verdict } from "../claims.types";
import { claimPath, VERDICT_ICONS } from "./claim-question";

const messages = getMessages();
const t = messages.claims;

// Where the claim stands, then the texts themselves. "guess": what the reader
// chose, if anything.
export function ClaimAnswer({ claim, guess }: { claim: Claim; guess: Verdict | null }) {
  const Icon = VERDICT_ICONS[claim.verdict];
  const right = guess === claim.verdict;
  return (
    <article data-claim={claim.slug} data-verdict={claim.verdict}>
      <h1 className="max-w-3xl font-display text-2xl leading-snug font-semibold text-balance sm:text-3xl">
        <span className="block text-lg font-normal text-muted-foreground">{t.lead}</span> {claim.claim}?
      </h1>
      <div data-tint="work" className="mt-5 rounded-3xl rounded-ss-none bg-(--tint)/12 p-5 sm:p-7">
        {guess && (
          <p className="mb-2 flex items-center gap-2 text-sm">
            {right ? (
              <span className="flex items-center gap-1.5 font-medium text-primary">
                <CircleCheck className="size-5" aria-hidden />
                {t.right}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {t.chosen}: {t.guesses[guess]}
              </span>
            )}
          </p>
        )}
        <p className="flex items-start gap-3 font-display text-2xl leading-snug font-semibold text-(--tint) sm:text-3xl">
          <Icon className="mt-1 size-7 shrink-0" aria-hidden />
          {t.verdicts[claim.verdict]}
        </p>
        {claim.note && <p className="mt-3 max-w-3xl">{claim.note}</p>}
        {claim.searched && (
          <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
            {t.searched}:{" "}
            <span className="ar text-lg text-foreground" lang="ar" translate="no">
              {claim.searched}
            </span>
            . {t.searchedHint}
          </p>
        )}
        {claim.status !== "published" && (
          <Badge variant="secondary" className="mt-3">
            {t.review}
          </Badge>
        )}
        {claim.next && (
          <p className="mt-4 text-sm">
            <Link href={claimPath(claim.next.slug)} className="inline-flex min-h-9 items-center gap-1.5 font-medium text-(--tint)">
              {t.next}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        )}
      </div>
      {claim.hard && <Note icon={<Scale className="size-5 shrink-0 text-primary" />}>{messages.assistantAnswers.hard}</Note>}
      <SourceCards id={`claim-${claim.slug}`} selection={claim.sources} sections={t.sections} />
      {claim.topic && (
        <p className="mt-4 text-sm">
          {messages.assistantAnswers.topic}{" "}
          <Link href={claim.topic.href} className="font-medium">
            {claim.topic.title}
          </Link>
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">{t.aboutTexts}</p>
      {claim.next && (
        <Button asChild className="mt-6 h-12 rounded-xl px-6 text-base">
          <Link href={claimPath(claim.next.slug)}>
            {t.next}
            <ArrowRight />
          </Link>
        </Button>
      )}
    </article>
  );
}
