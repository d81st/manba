import type { NextRequest } from "next/server";
import { getSession } from "@/shared/auth/auth";
import { defaultLocale } from "@/shared/i18n/locale";
import { isDatabaseConfigured } from "@/shared/db";
import { getAyahs } from "@/modules/quran/server";

// One ayah for the map card: GET /api/quran/ayah?a=2:255.
// The proxy already requires a session; this checks again next to the text.
export async function GET(request: NextRequest) {
  if (!(await getSession())) return Response.json({ error: "unauthorized" }, { status: 401 });
  const match = request.nextUrl.searchParams.get("a")?.match(/^(\d{1,3}):(\d{1,3})$/);
  if (!match || !isDatabaseConfigured()) return Response.json({ error: "bad_request" }, { status: 400 });
  const result = await getAyahs(Number(match[1]), Number(match[2]), Number(match[2]), defaultLocale);
  const hit = result.hits[0];
  if (!hit) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ address: `${hit.sura}:${hit.ayah}`, suraName: hit.suraName, text: hit.text });
}
