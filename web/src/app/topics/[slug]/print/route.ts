import { topicPrintPage } from "@/modules/exports/server";
import { isDatabaseConfigured } from "@/shared/db";

// The page the PDF of a published topic is printed from.
export async function GET(_request: Request, { params }: RouteContext<"/topics/[slug]/print">) {
  const { slug } = await params;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  const html = await topicPrintPage(slug);
  if (!html) return new Response("Not found", { status: 404 });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } });
}
