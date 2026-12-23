import { builtFile, fileResponse, isSlug, topicWordFile } from "@/modules/exports/server";

// A topic as a Word file. ?drafts=1 opens drafts, for an administrator only.
export async function GET(request: Request, { params }: RouteContext<"/topics/[slug]/word">) {
  const { slug } = await params;
  const asked = new URL(request.url).searchParams.get("drafts") === "1";
  return builtFile(async (session) => {
    const file = isSlug(slug) && (await topicWordFile(slug, asked && session.role === "admin"));
    return file ? fileResponse(file) : null;
  });
}
