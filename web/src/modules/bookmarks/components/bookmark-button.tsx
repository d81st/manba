"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { getMessages } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Modal } from "@/shared/ui/modal";
import { currentPlace, type Place } from "../bookmark.place";
import { MAX_NOTE, MAX_TITLE } from "../bookmark.validation";
import { type BookmarkFormState, saveBookmarkAction } from "../server/bookmark.actions";

const t = getMessages().bookmarks;

// "Add a bookmark": a small button in the corner of every page, above "report
// a mistake". The form already knows the place (the page and the fragment on
// screen) and proposes a name for it; the reader may change the name and add a note.
export function BookmarkButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place>({ page: "", title: "" });
  // A window closed by mistake keeps what was typed about the same place.
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState(false);
  if (pathname === "/login" || pathname.startsWith("/account/password") || pathname === "/bookmarks") return null;

  function show() {
    const now = currentPlace();
    if (saved || now.page !== place.page) setRound((n) => n + 1);
    setPlace(now);
    setSaved(false);
    setOpen(true);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="corner-button fixed end-3 bottom-16 z-40 size-10 rounded-full bg-card shadow-md in-data-keyboard:hidden print:hidden"
        aria-label={t.button}
        title={t.button}
        onClick={show}
      >
        <Bookmark />
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} label={t.dialogTitle} className="w-[min(32rem,calc(100vw-2rem))]">
        {(leave) => <BookmarkForm key={round} place={place} onSaved={() => setSaved(true)} onClose={() => setOpen(false)} leave={leave} />}
      </Modal>
    </>
  );
}

function BookmarkForm({
  place,
  onSaved,
  onClose,
  leave,
}: {
  place: Place;
  onSaved: () => void;
  onClose: () => void;
  leave: () => void;
}) {
  const [state, action, pending] = useActionState<BookmarkFormState, FormData>(saveBookmarkAction, {});
  const done = useRef(onSaved);
  useEffect(() => {
    if (state.saved) done.current();
  }, [state.saved]);
  // The link takes the place of the step the window added to the history.
  const go = () => {
    leave();
    onClose();
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3 p-5"
    >
      <h2 className="text-lg font-semibold">{t.dialogTitle}</h2>
      {state.saved ? (
        <>
          <p role="status">{t.saved}</p>
          <div className="flex items-center justify-between gap-2">
            <Link href="/bookmarks" replace onNavigate={go}>
              {t.all}
            </Link>
            <Button type="button" onClick={onClose}>
              {t.close}
            </Button>
          </div>
        </>
      ) : (
        <>
          <input type="hidden" name="page" value={place.page} />
          <p className="text-sm break-all">
            <span className="text-muted-foreground">{t.where}:</span> <bdi dir="ltr">{readable(place.page)}</bdi>
          </p>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.name}
            <Input name="title" required maxLength={MAX_TITLE} defaultValue={place.title.slice(0, MAX_TITLE)} className="font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.note}
            <Input name="note" maxLength={MAX_NOTE} className="font-normal" />
          </label>
          {state.problem && (
            <p role="alert" className="text-sm text-destructive">
              {t.problems[state.problem]}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <Link href="/bookmarks" replace className="text-sm" onNavigate={go}>
              {t.all}
            </Link>
            <span className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t.close}
              </Button>
              <Button type="submit" disabled={pending}>
                {t.save}
              </Button>
            </span>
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
