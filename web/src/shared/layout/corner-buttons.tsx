"use client";

import { useEffect } from "react";

const JITTER = 8; // px: a trembling finger is not scrolling
const TOP = 160; // px: the header with its own "Menu" button is still close

// The round buttons in the corner lie over the text. On a phone they leave
// while the page is read on (scrolled down) and come back on the way up.
// data-away: reading on. data-below: the header is out of sight, so the corner
// offers the menu too (site-sidebar.tsx). The look is in globals.css.
export function CornerButtons() {
  useEffect(() => {
    const root = document.documentElement;
    let was = window.scrollY;
    const look = () => {
      // Pulled past the edge on an iPhone: not a move of the page.
      const y = Math.min(Math.max(window.scrollY, 0), root.scrollHeight - window.innerHeight);
      root.toggleAttribute("data-below", y > TOP);
      if (Math.abs(y - was) < JITTER) return;
      root.toggleAttribute("data-away", y > was && y > JITTER);
      was = y;
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  return null;
}
