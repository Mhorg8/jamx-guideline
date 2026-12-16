import { z } from "zod";
import { recordDocumentFeedback } from "@/src/lib/documents";
import { AppError } from "@/src/lib/errors";
import { cors, readJson, respond } from "@/src/lib/http";
import { documentKey, id, routePath } from "@/src/lib/validation";

export const runtime = "nodejs";
const input = z.strictObject({ route: routePath, key: documentKey, responseId: id, helpful: z.boolean() });
const headers = (request: Request) => cors(request, "POST, OPTIONS");

export function POST(request: Request) {
  const responseHeaders = headers(request);
  return respond(async () => {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin && !responseHeaders.has("Access-Control-Allow-Origin")) {
      throw new AppError("ORIGIN_FORBIDDEN", "This origin cannot submit feedback", 403);
    }
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      throw new AppError("INVALID_CONTENT_TYPE", "Expected application/json", 415);
    }
    const { route, key, responseId, helpful } = input.parse(await readJson(request));
    recordDocumentFeedback(route, key, responseId, helpful);
  }, 204, responseHeaders);
}

export const OPTIONS = (request: Request) => new Response(null, { status: 204, headers: headers(request) });
