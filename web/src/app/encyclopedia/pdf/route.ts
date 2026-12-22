import { ENCYCLOPEDIA_PDF, pdfResponse } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";
import { connection } from "next/server";

// «Энциклопедия целиком» as a ready PDF file.
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  return pdfResponse(ENCYCLOPEDIA_PDF);
}
