"use client";

import { GuessDeck } from "@/shared/guess/guess-deck";
import { getMessages } from "@/shared/i18n";
import type { ClaimLink } from "../claims.types";
import { claimPath, ClaimQuestion } from "./claim-question";

const t = getMessages().claims;

export function ClaimsDeck({ claims }: { claims: ClaimLink[] }) {
  return (
    <GuessDeck game="claims" title={t.all} path={claimPath} items={claims.map((c) => ({ slug: c.slug, label: c.claim }))}>
      {(item) => <ClaimQuestion claim={{ slug: item.slug, claim: item.label }} />}
    </GuessDeck>
  );
}
