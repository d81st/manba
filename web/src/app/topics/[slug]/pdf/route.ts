import { isSlug, pdfResponse, readerFile, topicPdfName } from "@/modules/exports/server";

// The ready PDF file of a published topic.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/pdf">) {
  const { slug } = await params;
  return readerFile(async () => (isSlug(slug) ? pdfResponse(topicPdfName(slug)) : null));
}
