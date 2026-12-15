import { createDocument, listDocuments } from "@/src/lib/documents";
import { readJson, respond } from "@/src/lib/http";
import { documentInput, listQuery } from "@/src/lib/validation";
export const runtime = "nodejs";
export const GET = (request: Request) => respond(() => listDocuments(listQuery.parse(Object.fromEntries(new URL(request.url).searchParams))));
export const POST = (request: Request) => respond(async () => createDocument(documentInput.parse(await readJson(request))), 201);
