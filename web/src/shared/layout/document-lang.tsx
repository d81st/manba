"use client";

import { useLayoutEffect, useRef } from "react";
import type { Locale } from "@/shared/i18n";

// The root <html> stays in the static shell. This sets its language once the
// request has chosen one, before the browser paints.
export function DocumentLang({ locale }: { locale: Locale }) {
  const shown = useRef(locale);
  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    // The language was switched on an open page. Client components read it from
    // the document while they render, and those drawn together with this change
    // still read the old one: a whole load leaves no word in the other language.
    if (shown.current !== locale) window.location.reload();
  }, [locale]);
  return null;
}
