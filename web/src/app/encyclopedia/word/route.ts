import { encyclopediaWordFile, fileResponse } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";
import { connection } from "next/server";

// «Энциклопедия целиком» as a Word file: everything published, for every
// reader who has signed in (src/proxy.ts closes the rest).
export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  return fileResponse(await encyclopediaWordFile());
}
