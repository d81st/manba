import { builtFile, encyclopediaEpubFile, fileResponse } from "@/modules/exports/server";

// «Энциклопедия целиком» as an e-book: everything published, for every
// reader who has signed in.
export function GET() {
  return builtFile(async () => fileResponse(await encyclopediaEpubFile()));
}
