import { publishedDocuments } from "@/src/lib/documents";
import { cors, respond } from "@/src/lib/http";
import { routePath } from "@/src/lib/validation";
export const runtime = "nodejs";
export const GET = (request: Request) => respond(() => {
  const params = new URL(request.url).searchParams;
  return publishedDocuments(routePath.parse(params.get("route")));
}, 200, cors(request));
export const OPTIONS = (request: Request) => new Response(null, { status: 204, headers: cors(request) });
