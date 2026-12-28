"use client";

import { useEffect } from "react";

const SMALLEST = 120; // px: less than this is the address bar, not a keyboard

// The keyboard of a phone lies over the page and hides what is fixed to the
// foot of the screen (on an iPhone always). --keyboard is how much it covers;
// the save bar and the windows stand above it, the corner buttons step aside.
export function KeyboardInset() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;
    const measure = () => {
      const covered = Math.round(root.clientHeight - view.height - view.offsetTop);
      // A page zoomed in with two fingers looks the same: not a keyboard.
      const open = covered > SMALLEST && view.scale < 1.05;
      root.toggleAttribute("data-keyboard", open);
      if (open) {
        root.style.setProperty("--keyboard", `${covered}px`);
        root.style.setProperty("--viewport-top", `${Math.round(view.offsetTop)}px`);
      } else {
        root.style.removeProperty("--keyboard");
        root.style.removeProperty("--viewport-top");
      }
    };
    measure();
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
    };
  }, []);
  return null;
}
