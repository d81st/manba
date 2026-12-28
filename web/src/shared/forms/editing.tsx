"use client";

import { CircleAlert, History } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { activeLocale, getMessages } from "@/shared/i18n";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { type Draft, dropDraft, fillForm, formStart, formText, readDraft, writeDraft } from "./drafts";
import type { EditState, SaveConflict } from "./revision";

const t = getMessages().forms.editing;
const PAUSE = 500; // ms without typing before the draft is written

const when = (at: string | number) =>
  at ? new Date(at).toLocaleString(activeLocale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";

// The record was saved by someone else meanwhile: nothing was written, and the
// person decides, having seen the fresh version.
function ConflictNote({ conflict }: { conflict: SaveConflict }) {
  const pathname = usePathname();
  const note = useRef<HTMLDivElement>(null);
  // The save button may be far below: bring the news into view.
  // In braces: a new Chrome returns a promise here, and React would call it as a clean-up.
  useEffect(() => {
    note.current?.scrollIntoView({ block: "center" });
  }, [conflict]);
  return (
    <Alert ref={note} variant="destructive" data-conflict>
      <CircleAlert className="size-4" />
      <AlertDescription>
        <p className="font-medium">{t.conflict.replace("{who}", conflict.by || t.someone).replace("{when}", when(conflict.at))}</p>
        <p>{t.conflictHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={pathname} target="_blank" rel="noopener" className="no-underline">
              {t.fresh}
            </a>
          </Button>
          <Button type="submit" name="over" value={conflict.revision} variant="outline" size="sm">
            {t.over}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

function DraftNote({ draft, stale, onTake, onDrop }: { draft: Draft; stale: boolean; onTake: () => void; onDrop: () => void }) {
  return (
    <Alert data-draft>
      <History className="size-4" />
      <AlertDescription>
        <p className="font-medium text-foreground">{t.draft.replace("{when}", when(draft.at))}</p>
        {stale && <p>{t.draftStale}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onTake}>
            {t.take}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onDrop}>
            {t.drop}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

// For a form whose fields live in React state and go as one JSON value: put it
// at the top of the form. Sends the revision, keeps the draft, offers it back
// and shows a conflict. "name" is the record: "topic:12", "topic:new".
export function Editing({
  name,
  revision = "",
  payload,
  state,
  onRestore,
  own = false,
}: {
  name: string;
  revision?: string;
  payload: string;
  state: Partial<EditState>;
  onRestore: (data: never) => void;
  own?: boolean; // a reader's text: for this tab only
}) {
  const input = useRef<HTMLInputElement>(null);
  const [base, setBase] = useState(revision);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.revision) setBase(state.revision);
  }
  const [offer, setOffer] = useState<Draft | null>(null);
  const stored = useRef(payload); // what the server has
  const sent = useRef<string | null>(null);
  const latest = useRef({ payload, base });
  useEffect(() => {
    latest.current = { payload, base };
  });

  useEffect(() => {
    const keep = (extra?: Partial<Draft>) => {
      const { payload: data, base: from } = latest.current;
      if (data !== stored.current) writeDraft(name, { data, base: from, at: Date.now(), ...extra }, own);
    };
    const onSubmit = () => {
      sent.current = latest.current.payload;
      keep({ sent: true });
    };
    const onHide = () => keep();
    const form = input.current?.form;
    form?.addEventListener("submit", onSubmit);
    window.addEventListener("pagehide", onHide);
    // Read after the first paint: the server knows nothing of drafts.
    const timer = setTimeout(() => {
      const draft = readDraft(name, own);
      if (!draft) return;
      // Sent, and the record has moved on: that was the save itself (the form
      // opens anew when the status changes). A refused text is no longer "sent".
      if (draft.data === latest.current.payload || (draft.sent && draft.base !== latest.current.base)) dropDraft(name, own);
      else setOffer(draft);
    });
    return () => {
      clearTimeout(timer);
      form?.removeEventListener("submit", onSubmit);
      window.removeEventListener("pagehide", onHide);
    };
  }, [name, own]);

  // Saved: what was sent is what the server has now.
  useEffect(() => {
    if (!state.saved) {
      if (sent.current === null) return;
      sent.current = null; // refused: the text waits as an ordinary draft
      const { payload: data, base: from } = latest.current;
      writeDraft(name, { data, base: from, at: Date.now() }, own);
      return;
    }
    if (sent.current === null) {
      dropSent(`${name.split(":")[0]}:new`, own); // arrived from the form of a new record
      return;
    }
    stored.current = sent.current;
    sent.current = null;
    if (latest.current.payload === stored.current) dropDraft(name, own);
  }, [state, name, own]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (payload === stored.current) return;
      writeDraft(name, { data: payload, base: latest.current.base, at: Date.now() }, own);
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [payload, name, own]);

  return (
    <>
      <input ref={input} type="hidden" name="revision" value={base} />
      {offer && (
        <DraftNote
          draft={offer}
          stale={offer.base !== base}
          onTake={() => {
            onRestore(JSON.parse(offer.data) as never);
            setBase(offer.base);
            setOffer(null);
          }}
          onDrop={() => {
            setOffer(null);
            if (latest.current.payload === stored.current) dropDraft(name, own);
          }}
        />
      )}
      {state.conflict && <ConflictNote conflict={state.conflict} />}
    </>
  );
}

function dropSent(name: string, own: boolean) {
  if (readDraft(name, own)?.sent) dropDraft(name, own);
}

// On the page a new record is opened at after it was sent.
export function DraftSent({ name, own = false }: { name: string; own?: boolean }) {
  useEffect(() => {
    dropSent(name, own);
  }, [name, own]);
  return null;
}

// The same for a plain form with uncontrolled boxes. "saved" and "refused": how
// the last save of this page ended (from the address, or the state of the action).
export function FormDraft({
  name,
  revision = "",
  saved = false,
  refused = false,
  conflict,
}: {
  name: string;
  revision?: string;
  saved?: unknown;
  refused?: boolean;
  conflict?: SaveConflict;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [offer, setOffer] = useState<Draft | null>(null);
  const outcome = useRef({ saved, refused });

  useEffect(() => {
    outcome.current = { saved, refused };
    const form = input.current?.form;
    if (!form) return;
    let timer = 0;
    const keep = (sent: boolean) => {
      const data = formText(form);
      if (data !== formStart(form)) writeDraft(name, { data, base: revision, at: Date.now(), sent });
    };
    const onInput = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => keep(false), PAUSE);
    };
    const onSubmit = () => {
      clearTimeout(timer);
      keep(true);
    };
    const onHide = () => {
      if (!readDraft(name)?.sent) keep(false);
    };
    // After opening and after every answer of the server: a saved text is
    // forgotten, any other is offered back, its fold opened.
    const settle = () => {
      const draft = readDraft(name);
      if (!draft) return setOffer(null);
      const { saved: passed, refused: failed } = outcome.current;
      if ((draft.sent && !failed && (passed || draft.base !== revision)) || draft.data === formStart(form)) {
        dropDraft(name);
        return setOffer(null);
      }
      if (draft.sent) writeDraft(name, { ...draft, sent: false });
      if (draft.data === formText(form)) return setOffer(null); // still in the boxes
      setOffer(draft);
      const fold = form.closest("details");
      if (fold) fold.open = true;
      if (draft.sent) form.scrollIntoView({ block: "center" });
    };
    // React empties an uncontrolled form when its action has returned.
    const onReset = () => {
      setTimeout(settle);
    };
    form.addEventListener("input", onInput);
    form.addEventListener("submit", onSubmit);
    form.addEventListener("reset", onReset);
    window.addEventListener("pagehide", onHide);
    const first = setTimeout(settle);
    return () => {
      clearTimeout(first);
      clearTimeout(timer);
      form.removeEventListener("input", onInput);
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("reset", onReset);
      window.removeEventListener("pagehide", onHide);
    };
  }, [name, revision, saved, refused]);

  return (
    <>
      <input ref={input} type="hidden" name="revision" value={revision} />
      {offer && !conflict && (
        <DraftNote
          draft={offer}
          stale={offer.base !== revision}
          onTake={() => {
            if (input.current?.form) fillForm(input.current.form, offer.data);
            setOffer(null);
          }}
          onDrop={() => {
            dropDraft(name);
            setOffer(null);
          }}
        />
      )}
      {conflict && <ConflictNote conflict={conflict} />}
    </>
  );
}
