import { ZodError } from "zod";
import { AppError } from "./errors";

export async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new AppError("INVALID_JSON", "Request body is required");
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_000_000) {
        await reader.cancel();
        throw new AppError("BODY_TOO_LARGE", "Request exceeds 1 MB", 422);
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("INVALID_JSON", "Invalid JSON request body");
  } finally {
    reader.releaseLock();
  }
}

export function cors(request: Request, methods = "GET, OPTIONS") {
  const headers = new Headers({ Vary: "Origin", "Cache-Control": "no-store" });
  const origin = request.headers.get("origin");
  const allowed = (process.env.PUBLIC_API_ALLOWED_ORIGINS ?? "").split(",").map((value) => value.trim());
  if (origin && allowed.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", methods);
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return headers;
}

export async function respond(action: () => unknown, status = 200, headers = new Headers({ "Cache-Control": "no-store" })) {
  try {
    const data = await action();
    return status === 204 ? new Response(null, { status, headers }) : Response.json({ success: true, data }, { status, headers });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json({ success: false, error: { code: "INVALID_INPUT", message: "Invalid request", details: error.issues } }, { status: 422, headers });
    }
    if (error instanceof AppError) {
      return Response.json({ success: false, error: { code: error.code, message: error.message } }, { status: error.status, headers });
    }
    console.error({ event: "dochub_request_failed", error });
    return Response.json({ success: false, error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } }, { status: 500, headers });
  }
}
