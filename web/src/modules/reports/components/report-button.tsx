"use client";

import { Flag } from "lucide-react";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { getMessages } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { Field } from "@/shared/ui/field";
import { Modal } from "@/shared/ui/modal";
import { MAX_MESSAGE, MAX_QUOTE } from "../report.validation";
import { type ReportFormState, sendReportAction } from "../server/report.actions";

const t = getMessages().reports;

// "Report a mistake": a small button in the corner of every page. It opens a
// form that already knows the page (with the #anchor of the chosen fragment)
// and the text the reader had selected; the reader adds what is wrong.
export function ReportButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ page: "", quote: "" });
  // A window closed by mistake keeps what was typed; a sent one starts clean.
  const [round, setRound] = useState(0);
  const [sent, setSent] = useState(false);
  if (pathname === "/login" || pathname.startsWith("/account/password")) return null;

  function show() {
    setPlace({
      page: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      quote: (window.getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUOTE),
    });
    if (sent) setRound((n) => n + 1);
    setSent(false);
    setOpen(true);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="corner-button fixed end-3 bottom-3 z-40 size-10 rounded-full bg-card shadow-md in-data-keyboard:hidden print:hidden"
        aria-label={t.button}
        title={t.button}
        // Keep the selection: pressing a button would otherwise clear it.
        onPointerDown={(e) => e.preventDefault()}
        onClick={show}
      >
        <Flag />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label={t.title} className="w-[min(34rem,calc(100vw-2rem))]">
        {() => <ReportForm key={round} place={place} onSent={() => setSent(true)} onClose={() => setOpen(false)} />}
      </Modal>
    </>
  );
}

function ReportForm({ place, onSent, onClose }: { place: { page: string; quote: string }; onSent: () => void; onClose: () => void }) {
  const [state, action, pending] = useActionState<ReportFormState, FormData>(sendReportAction, {});
  const done = useRef(onSent);
  useEffect(() => {
    if (state.sent) done.current();
  }, [state.sent]);
  return (
    <form
      // By hand: a form action empties the boxes, and a refused text should stay.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3 p-5"
    >
      <h2 className="text-lg font-semibold">{t.title}</h2>
      {state.sent ? (
        <>
          <p role="status">{t.sent}</p>
          <div className="flex justify-end">
            <Button type="button" onClick={onClose}>
              {t.cancel}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{t.intro}</p>
          <input type="hidden" name="page" value={place.page} />
          <input type="hidden" name="quote" value={place.quote} />
          <p className="text-sm break-all">
            <span className="text-muted-foreground">{t.where}:</span> <bdi dir="ltr">{readable(place.page)}</bdi>
          </p>
          {place.quote ? (
            <div className="text-sm">
              <span className="text-muted-foreground">{t.quote}:</span>
              <blockquote className="mt-1 max-h-28 overflow-auto rounded-md border-s-2 border-primary bg-muted/40 px-3 py-1.5" dir="auto">
                {place.quote}
              </blockquote>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t.quoteHint}</p>
          )}
          <Field id="report-message" label={t.message} error={state.problem ? t.problems[state.problem] : undefined}>
            <Textarea
              id="report-message"
              name="message"
              required
              minLength={5}
              maxLength={MAX_MESSAGE}
              rows={4}
              placeholder={t.placeholder}
              autoFocus
            />
          </Field>
          {/* The main action first and large; leaving is the quieter one. */}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit" size="lg" disabled={pending}>
              {t.send}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}

// "/quran/search?q=%D9%86" as the reader sees it in the address bar.
function readable(page: string) {
  try {
    return decodeURI(page);
  } catch {
    return page;
  }
}
