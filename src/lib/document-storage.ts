import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";

type Body = { contentJson: string; contentHtml: string };
const maxBodyBytes = 8 * 1024 * 1024;
const directory = () => resolve(/* turbopackIgnore: true */ process.env.DOCUMENT_CONTENT_DIR || "./data/content");

export function writeDocumentBody(body: Body) {
  const serialized = Buffer.from(JSON.stringify(body));
  if (serialized.length > maxBodyBytes) throw new RangeError("Document body exceeds the storage limit");
  const hash = createHash("sha256").update(serialized).digest("hex");
  const folder = directory();
  const filename = join(/* turbopackIgnore: true */ folder, `${hash}.json.gz`);
  mkdirSync(folder, { recursive: true });
  if (existsSync(filename)) return hash;
  const temporary = join(/* turbopackIgnore: true */ folder, `.${randomUUID()}.tmp`);
  try {
    writeFileSync(/* turbopackIgnore: true */ temporary, gzipSync(serialized), { flag: "wx", flush: true });
    renameSync(/* turbopackIgnore: true */ temporary, filename);
  } finally {
    if (existsSync(temporary)) unlinkSync(/* turbopackIgnore: true */ temporary);
  }
  return hash;
}

export function readDocumentBody(row: Body & { contentRef: string | null }): Body {
  if (!row.contentRef) return { contentJson: row.contentJson, contentHtml: row.contentHtml };
  if (!/^[a-f0-9]{64}$/.test(row.contentRef)) throw new Error("Invalid document content reference");
  const filename = join(/* turbopackIgnore: true */ directory(), `${row.contentRef}.json.gz`);
  const data = gunzipSync(readFileSync(/* turbopackIgnore: true */ filename), { maxOutputLength: maxBodyBytes });
  const body: Body = JSON.parse(data.toString("utf8"));
  return body;
}
