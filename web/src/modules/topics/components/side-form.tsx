"use client";

import { Plus } from "lucide-react";
import { startTransition, useActionState } from "react";
import { FormDraft } from "@/shared/forms/editing";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { Messages } from "@/shared/i18n";
import { saveSideAction, type SideFormState } from "../server/side.actions";
import type { Side } from "../topic.types";

// One row of the sides list, or (side = null) the row that adds a new side.
export function SideForm({ side, revision, nextPosition, t }: { side: Side | null; revision?: string; nextPosition: number; t: Messages["admin"]["sides"] }) {
  const [state, action, pending] = useActionState<SideFormState, FormData>(saveSideAction.bind(null, side?.id ?? null), {
    problems: [],
  });
  const errors = state.problems.map((p) => t.errors[p.code as keyof typeof t.errors] ?? t.errors.invalid);

  return (
    <form
      // By hand: a form action empties the boxes, and a refused text should stay.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(() => action(data));
      }}
      className="grid gap-2 rounded-lg border bg-card p-3 sm:grid-cols-[1fr_12rem_6rem_auto] sm:items-end"
    >
      <div className="empty:hidden sm:col-span-4">
        <FormDraft name={`position_side:${side?.id ?? "new"}`} revision={state.revision ?? revision} saved={state.saved && state} refused={Boolean(state.conflict || state.problems?.length)} conflict={state.conflict} />
      </div>
      <label className="space-y-1 text-sm">
        <span className="text-muted-foreground">{t.name}</span>
        <Input name="title" defaultValue={side?.title ?? ""} required />
      </label>
      <label className="space-y-1 text-sm">
        <span className="text-muted-foreground">{t.slug}</span>
        <Input name="slug" defaultValue={side?.slug ?? ""} required />
      </label>
      <label className="space-y-1 text-sm">
        <span className="text-muted-foreground">{t.order}</span>
        <Input name="position" type="number" min={0} defaultValue={side?.position ?? nextPosition} />
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" variant={side ? "outline" : "default"} disabled={pending}>
          {!side && <Plus />}
          {side ? t.save : t.add}
        </Button>
        {side && (
          <span className="text-xs text-muted-foreground">
            {t.used}: {side.used}
          </span>
        )}
      </div>
      {errors.length > 0 && <p className="text-sm text-destructive sm:col-span-4">{errors.join(" ")}</p>}
      {state.saved && errors.length === 0 && <p className="text-sm text-muted-foreground sm:col-span-4">{t.saved}</p>}
    </form>
  );
}
