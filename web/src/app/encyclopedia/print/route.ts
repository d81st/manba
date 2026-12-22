import { encyclopediaPrintPage } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";
import { connection } from "next/server";

// The page the PDF of the whole encyclopedia is printed from.
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  return new Response(await encyclopediaPrintPage(), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
