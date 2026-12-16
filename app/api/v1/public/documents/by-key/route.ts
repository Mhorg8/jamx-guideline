import { publishedDocument } from "@/src/lib/documents";
import { cors, respond } from "@/src/lib/http";
import { documentKey, routePath } from "@/src/lib/validation";
import { documentMarkdown } from "@/src/lib/markdown";
export const runtime = "nodejs";
export const GET = (request: Request) => respond(() => {
  const url = new URL(request.url);
  const { contentHtml, ...data } = publishedDocument(routePath.parse(url.searchParams.get("route")), documentKey.parse(url.searchParams.get("key")));
  const publicOrigin = process.env.DOCHUB_PUBLIC_ORIGIN ?? url.origin;
  return { ...data, contentMarkdown: documentMarkdown(contentHtml, publicOrigin) };
}, 200, cors(request));
export const OPTIONS = (request: Request) => new Response(null, { status: 204, headers: cors(request) });
