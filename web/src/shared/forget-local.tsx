"use client";

import { useEffect } from "react";
import { forgetAll } from "./local-store";

// On the login page: signing out leaves no trace of what was read here.
export function ForgetLocal() {
  useEffect(forgetAll, []);
  return null;
}
