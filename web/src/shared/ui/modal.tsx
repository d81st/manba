"use client";

import { useEffect, useRef } from "react";
import { cn } from "./utils";
import { useBackClose } from "./use-back-close";

// A window over the page: the browser's own dialog. Closed by Esc, by a press
// outside and by "back"; above the keyboard of a phone it shrinks and scrolls.
export function Modal({
  open,
  onClose,
  label,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: (leave: () => void) => React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const leave = useBackClose(open, onClose);
  useEffect(() => {
    const el = dialog.current;
    if (open && !el?.open) el?.showModal();
    if (!open && el?.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className={cn(
        "top-(--viewport-top,0px) bottom-(--keyboard,0px) m-auto max-h-[calc(100dvh-var(--keyboard,0px)-2rem)] overflow-y-auto rounded-xl border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-black/40",
        className,
      )}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      {children(leave)}
    </dialog>
  );
}
