"use client";

import { useEffect } from "react";
import { dropReaderDrafts } from "./forms/drafts";
import { forgetAll } from "./local-store";

// On the login page: signing out leaves no trace of what was read here.
export function ForgetLocal() {
  useEffect(() => {
    forgetAll();
    dropReaderDrafts();
  }, []);
  return null;
}
