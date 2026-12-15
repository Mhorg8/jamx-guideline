import { deleteDocument, getDocument, updateDocument } from "@/src/lib/documents";
import { readJson, respond } from "@/src/lib/http";
import { documentPatch, id } from "@/src/lib/validation";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export const GET = (_request: Request, context: Context) => respond(async () => getDocument(id.parse((await context.params).id)));
export const PATCH = (request: Request, context: Context) => respond(async () => updateDocument(id.parse((await context.params).id), documentPatch.parse(await readJson(request))));
export const DELETE = (_request: Request, context: Context) => respond(async () => deleteDocument(id.parse((await context.params).id)), 204);
