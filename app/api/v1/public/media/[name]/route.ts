import { serveImage } from "@/src/lib/media";

export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  return serveImage((await context.params).name);
}
