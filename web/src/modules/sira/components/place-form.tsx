"use client";

import { startTransition, useActionState, useState } from "react";
import { Editing } from "@/shared/forms/editing";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import type { Messages } from "@/shared/i18n";
import type { PlaceInput } from "../sira.validation";
import { Field } from "@/shared/ui/field";
import { savePlaceAction, type SiraFormState } from "../server/sira.actions";
import { slugify } from "@/shared/forms/input";
import { FormNotes, messageOf, NumberInput } from "@/shared/forms/form-kit";

const EMPTY: PlaceInput = { slug: "", name: "", nameAr: "", lat: null, lon: null, coordSource: "", reason: "" };

export function PlaceForm({ id, initial, revision, saved, messages }: { id: number | null; initial: PlaceInput | null; revision?: string; saved: boolean; messages: Messages }) {
  const t = messages.admin.sira;
  const [form, setForm] = useState<PlaceInput>(initial ?? EMPTY);
  const [state, action, pending] = useActionState<SiraFormState, FormData>(savePlaceAction.bind(null, id), { problems: [], saved });
  const set = <K extends keyof PlaceInput>(key: K, value: PlaceInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const problem = (field: string) => messageOf(t, state.problems.find((p) => p.field === field));

  return (
    <form
      className="mt-6 space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="payload" value={JSON.stringify(form)} />
      <Editing
        name={`place:${id ?? "new"}`}
        revision={revision}
        payload={JSON.stringify(form)}
        state={state}
        onRestore={(data: PlaceInput) => setForm(data)}
      />
      <FormNotes problems={state.problems} saved={state.saved} pending={pending} t={t} />
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2">
          <Field id="name" label={t.name} error={problem("name")}>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!id) set("slug", slugify(e.target.value));
              }}
            />
          </Field>
          <Field id="slug" label={t.slug} hint={t.slugHint} error={problem("slug")}>
            <Input id="slug" value={form.slug} disabled={Boolean(id)} onChange={(e) => set("slug", e.target.value.toLowerCase())} />
          </Field>
          <Field id="nameAr" label={t.nameAr} error={problem("nameAr")}>
            <Input id="nameAr" dir="rtl" lang="ar" translate="no" className="ar text-lg" value={form.nameAr} onChange={(e) => set("nameAr", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="lat" label={t.lat} error={problem("lat")}>
              <NumberInput id="lat" step="0.00001" value={form.lat} onChange={(v) => set("lat", v)} />
            </Field>
            <Field id="lon" label={t.lon}>
              <NumberInput id="lon" step="0.00001" value={form.lon} onChange={(v) => set("lon", v)} />
            </Field>
          </div>
          <Field id="coordSource" label={t.coordSource} hint={t.coordSourceHint} error={problem("coordSource")} wide>
            <Input id="coordSource" value={form.coordSource} onChange={(e) => set("coordSource", e.target.value)} />
          </Field>
          <Field id="reason" label={t.reason} wide>
            <Input id="reason" value={form.reason} onChange={(e) => set("reason", e.target.value)} />
          </Field>
        </CardContent>
      </Card>
      <Button type="submit" disabled={pending}>
        {t.save}
      </Button>
    </form>
  );
}
