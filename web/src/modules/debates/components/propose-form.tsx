"use client";

import { useActionState, useMemo, useState } from "react";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Editing } from "@/shared/forms/editing";
import { Button } from "@/shared/ui/button";
import { Field, NativeSelect } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { MAX_QUESTION, MIN_QUESTION } from "../debate.validation";
import { type DebateFormState, proposeDebateAction } from "../server/debate.actions";
import { FormProblem } from "./form-problem";

const t = getMessages().debates;

export function ProposeForm() {
  const [state, action, pending] = useActionState<DebateFormState, FormData>(proposeDebateAction, {});
  // A new answer of the server each time: a posted question leads to its own page.
  const outcome = useMemo(() => ({ saved: false, code: state.problem }), [state]);
  const [question, setQuestion] = useState("");
  const [partner, setPartner] = useState("");
  const [topic, setTopic] = useState("");
  return (
    <form action={action} className="mt-6 flex max-w-xl flex-col gap-5">
      <Editing
        name="debate:new"
        payload={JSON.stringify({ question, partner, topic })}
        state={outcome}
        onRestore={(data: { question: string; partner: string; topic: string }) => {
          setQuestion(data.question);
          setPartner(data.partner);
          setTopic(data.topic);
        }}
        own
      />
      <FormProblem code={state.problem} />
      <Field id="question" label={t.question} hint={t.questionHint}>
        <Textarea
          id="question"
          name="question"
          required
          minLength={MIN_QUESTION}
          maxLength={MAX_QUESTION}
          rows={3}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
      </Field>
      <Field id="partner" label={t.partner} hint={t.partnerHint}>
        <Input id="partner" name="partner" required maxLength={80} autoComplete="off" value={partner} onChange={(event) => setPartner(event.target.value)} />
      </Field>
      <Field id="language" label={t.language} hint={t.languageHint}>
        <NativeSelect id="language" name="language" defaultValue={activeLocale()} className="sm:w-64">
          <option value="ru">{t.languages.ru}</option>
          <option value="en">{t.languages.en}</option>
        </NativeSelect>
      </Field>
      <Field id="topic" label={t.topic} hint={t.topicHint} optional={getMessages().forms.optional}>
        <Input id="topic" name="topic" maxLength={80} autoComplete="off" value={topic} onChange={(event) => setTopic(event.target.value)} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-fit">
        {t.propose}
      </Button>
    </form>
  );
}
