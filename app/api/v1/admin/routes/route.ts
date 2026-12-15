import { createRoute, listRoutes } from "@/src/lib/documents";
import { readJson, respond } from "@/src/lib/http";
import { routeInput } from "@/src/lib/validation";
export const runtime = "nodejs";
export const GET = () => respond(listRoutes);
export const POST = (request: Request) => respond(async () => createRoute(routeInput.parse(await readJson(request))), 201);
