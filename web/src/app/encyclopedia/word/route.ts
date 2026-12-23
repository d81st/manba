import { builtFile, encyclopediaWordFile, fileResponse } from "@/modules/exports/server";

// «Энциклопедия целиком» as a Word file: everything published, for every
// reader who has signed in.
export function GET() {
  return builtFile(async () => fileResponse(await encyclopediaWordFile()));
}
