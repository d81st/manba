import "server-only";
import { connection } from "next/server";
import { getMessages } from "@/shared/i18n";
import { isDatabaseConfigured } from "@/shared/db";
import { PdfLink } from "../components/download-link";
import { ENCYCLOPEDIA_PDF } from "../pdf.names";
import { getPdfInfo } from "./pdf.store";

// The link to the ready PDF of the whole encyclopedia, if it is printed.
export async function WholePdfLink() {
  await connection();
  const file = isDatabaseConfigured() ? await getPdfInfo(ENCYCLOPEDIA_PDF) : null;
  return file && <PdfLink href="/encyclopedia/pdf" label={getMessages().exports.wholePdf} file={file} />;
}
