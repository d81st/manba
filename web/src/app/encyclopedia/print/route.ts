import { builtFile, encyclopediaPrintPage, printResponse } from "@/modules/exports/server";

// The page the PDF of the whole encyclopedia is printed from.
export function GET() {
  return builtFile(async () => printResponse(await encyclopediaPrintPage()));
}
