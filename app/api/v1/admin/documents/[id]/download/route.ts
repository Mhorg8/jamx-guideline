import { getDocument } from "@/src/lib/documents";
import { sanitizeDocumentHtml } from "@/src/lib/content";
import { respond } from "@/src/lib/http";
import { id } from "@/src/lib/validation";

export const runtime = "nodejs";

function escapeText(value: string) {
  return value.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]!);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const document = getDocument(id.parse((await context.params).id));
    const origin = process.env.DOCHUB_PUBLIC_ORIGIN ?? new URL(request.url).origin;
    const title = escapeText(document.title);
    const content = sanitizeDocumentHtml(document.contentHtml, origin);
    const html = `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${title}</title><style>body{max-width:48rem;margin:2.5rem auto;padding:0 1rem;font:1rem/1.9 Tahoma,sans-serif;color:#262626}img{max-width:100%;height:auto}pre{direction:ltr;overflow:auto;background:#f5f5f5;padding:1rem}table{border-collapse:collapse;display:block;overflow:auto}td,th{border:1px solid #d4d4d4;padding:.4rem}</style><main><h1>${title}</h1><article dir="auto">${content}</article></main></html>`;
    return new Response(html, { headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${document.documentKey}.html"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    return respond(() => { throw error; });
  }
}
