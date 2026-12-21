import { getSession } from "@/shared/auth/auth";
import { isDatabaseConfigured } from "@/shared/db";
import { topicWordFile } from "@/modules/exports/server";

// A topic as a Word file. ?drafts=1 opens drafts, for an administrator only.
export async function GET(request: Request, { params }: RouteContext<"/topics/[slug]/word">) {
  const { slug } = await params;
  if (!/^[a-z][a-z0-9-]*$/.test(slug) || !isDatabaseConfigured()) return new Response("Not found", { status: 404 });
  const asked = new URL(request.url).searchParams.get("drafts") === "1";
  const drafts = asked && (await getSession())?.role === "admin";
  const file = await topicWordFile(slug, drafts);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.type,
      // A Latin name: browsers differ on non-Latin file names, the slug is readable.
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
