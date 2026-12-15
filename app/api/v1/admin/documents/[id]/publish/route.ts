import { transitionDocument } from "@/src/lib/documents";
import { respond } from "@/src/lib/http";
import { id } from "@/src/lib/validation";
export const runtime = "nodejs";
export const POST = (_request: Request, context: { params: Promise<{ id: string }> }) =>
  respond(async () => transitionDocument(id.parse((await context.params).id), "published"));
