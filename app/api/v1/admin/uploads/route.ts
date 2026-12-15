import { respond } from "@/src/lib/http";
import { uploadImage } from "@/src/lib/media";

export const runtime = "nodejs";
export const POST = (request: Request) => respond(() => uploadImage(request), 201);
