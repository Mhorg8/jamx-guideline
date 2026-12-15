import { deleteRoute, updateRoute } from "@/src/lib/documents";
import { readJson, respond } from "@/src/lib/http";
import { id, routePatch } from "@/src/lib/validation";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export const PATCH = (request: Request, context: Context) => respond(async () => updateRoute(id.parse((await context.params).id), routePatch.parse(await readJson(request))));
export const DELETE = (_request: Request, context: Context) => respond(async () => deleteRoute(id.parse((await context.params).id)), 204);
