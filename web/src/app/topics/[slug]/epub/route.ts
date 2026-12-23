import { builtFile, fileResponse, isSlug, topicEpubFile } from "@/modules/exports/server";

// A published topic as an e-book.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/epub">) {
  const { slug } = await params;
  return builtFile(async () => {
    const file = isSlug(slug) && (await topicEpubFile(slug));
    return file ? fileResponse(file) : null;
  });
}
