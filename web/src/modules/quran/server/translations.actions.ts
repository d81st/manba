"use server";

import { cookies } from "next/headers";
import { isTranslationsChoice, TRANSLATIONS_COOKIE } from "../quran.translation-choice";

// A year. The cookie is only which translations to show.
const YEAR = 60 * 60 * 24 * 365;

export async function chooseTranslations(formData: FormData) {
  const choice = formData.get("translations");
  if (!isTranslationsChoice(choice)) return;
  (await cookies()).set(TRANSLATIONS_COOKIE, choice, {
    path: "/quran",
    sameSite: "lax",
    maxAge: YEAR,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
