import { fileResponse, topicEpubFile } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";

// A published topic as an e-book.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/epub">) {
  const { slug } = await params;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  const file = await topicEpubFile(slug);
  return file ? fileResponse(file) : new Response("Not found", { status: 404 });
}
