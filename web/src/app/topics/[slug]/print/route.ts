import { builtFile, isSlug, printResponse, topicPrintPage } from "@/modules/exports/server";

// The page the PDF of a published topic is printed from.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/print">) {
  const { slug } = await params;
  return builtFile(async () => {
    const html = isSlug(slug) && (await topicPrintPage(slug));
    return html ? printResponse(html) : null;
  });
}
