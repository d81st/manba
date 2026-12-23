import { ENCYCLOPEDIA_PDF, pdfResponse, readerFile } from "@/modules/exports/server";

// «Энциклопедия целиком» as a ready PDF file.
export function GET() {
  return readerFile(() => pdfResponse(ENCYCLOPEDIA_PDF));
}
