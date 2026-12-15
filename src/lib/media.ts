import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "./errors";

const signatures = [
  { ext: "png", type: "image/png", valid: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  { ext: "jpg", type: "image/jpeg", valid: (b: Buffer) => b.subarray(0, 3).equals(Buffer.from([255, 216, 255])) },
  { ext: "webp", type: "image/webp", valid: (b: Buffer) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
];
const directory = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./data/uploads");

interface ImageStorage {
  save(name: string, data: Buffer): Promise<void>;
  read(name: string): Promise<Buffer>;
}
const storage: ImageStorage = {
  async save(name, data) {
    await mkdir(directory(), { recursive: true });
    await writeFile(/* turbopackIgnore: true */ path.join(directory(), name), data, { flag: "wx" });
  },
  read: (name) => readFile(/* turbopackIgnore: true */ path.join(/* turbopackIgnore: true */ directory(), name)),
};

export async function uploadImage(request: Request) {
  const configured = Number(process.env.MAX_UPLOAD_BYTES);
  const limit = Number.isSafeInteger(configured) && configured > 0 ? Math.min(configured, 20 * 1024 * 1024) : 5 * 1024 * 1024;
  const reader = request.body?.getReader();
  if (!reader) throw new AppError("INVALID_IMAGE", "Image required", 422);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new AppError("IMAGE_TOO_LARGE", "Image size limit exceeded", 422);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const buffer = Buffer.concat(chunks, length);
  const format = signatures.find(({ type, valid }) => request.headers.get("content-type") === type && valid(buffer));
  if (!format) throw new AppError("INVALID_IMAGE", "Use PNG, JPEG or WebP", 422);
  const name = `${randomUUID()}.${format.ext}`;
  await storage.save(name, buffer);
  return { url: `/api/v1/public/media/${name}` };
}

export async function serveImage(name: string) {
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(name)) return new Response(null, { status: 404 });
  try {
    const data = await storage.read(name);
    const type = signatures.find(({ ext }) => name.endsWith(`.${ext}`))!.type;
    return new Response(new Uint8Array(data), { headers: {
      "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable",
    } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Response(null, { status: 404 });
    throw error;
  }
}
