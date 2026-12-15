import { render } from "@/src/lib/documents";
import { readJson, respond } from "@/src/lib/http";
import { documentInput } from "@/src/lib/validation";

export const runtime = "nodejs";
export const POST = (request: Request) => respond(async () =>
  render(documentInput.pick({ contentJson: true }).parse(await readJson(request)).contentJson).contentHtml);
