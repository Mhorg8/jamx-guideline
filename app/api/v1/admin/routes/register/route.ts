import { createHash, timingSafeEqual } from "node:crypto";
import { registerRoute } from "@/src/lib/documents";
import { AppError } from "@/src/lib/errors";
import { readJson, respond } from "@/src/lib/http";
import { routeInput } from "@/src/lib/validation";

export const runtime = "nodejs";
const registrationInput = routeInput.pick({ path: true, displayName: true });
const digest = (value: string) => createHash("sha256").update(value).digest();

export const POST = (request: Request) => respond(async () => {
  const token = process.env.DOCHUB_ROUTE_REGISTRATION_TOKEN;
  if (!token) throw new AppError("REGISTRATION_DISABLED", "Route registration is disabled", 503);
  const authorization = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(authorization), digest(`Bearer ${token}`))) {
    throw new AppError("UNAUTHORIZED", "Invalid route registration credentials", 401);
  }
  return registerRoute(registrationInput.parse(await readJson(request)));
});
