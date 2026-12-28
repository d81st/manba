"use client";

import { useCallback, useEffect, useRef } from "react";

const MARK = "manbaWindow";

// "Back" (the button, the swipe on a phone) closes an open window instead of
// leaving the page: opening adds a step to the history, "back" takes it off.
// A link inside the window must replace that step: <Link replace onNavigate={leave}>.
export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  const leaving = useRef(false);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const mark = String(Math.random());
    const here = () => (window.history.state as Record<string, unknown> | null)?.[MARK] === mark;
    leaving.current = false;
    window.history.pushState({ ...window.history.state, [MARK]: mark }, "");
    const onBack = () => {
      if (!here()) latest.current();
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      // Closed by its own button: take the added step off.
      if (here() && !leaving.current) window.history.back();
    };
  }, [open]);
  return useCallback(() => {
    leaving.current = true;
  }, []);
}
