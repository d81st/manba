import { pdfResponse, topicPdfName } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";

// The ready PDF file of a published topic.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/pdf">) {
  const { slug } = await params;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  return pdfResponse(topicPdfName(slug));
}
