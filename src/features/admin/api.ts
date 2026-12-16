import type { DocumentationRoute, DocumentRecord } from "@/src/lib/db/schema";
export type AdminDocument = DocumentRecord & { feedback?: { helpful: number; unhelpful: number } };
export type DocumentItem = Pick<DocumentRecord, "id" | "documentKey" | "title" | "status" | "updatedAt" | "reviewOwner" | "reviewDueOn"> & { routePath: string };
export type DocumentPage = { items: DocumentItem[]; pagination: { total: number; pageCount: number } };

export class RequestError extends Error {
  constructor(message: string, public readonly code: string) { super(message); }
}

export async function admin<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  const response = await fetch(`/api/v1/admin/${path}`, {
    method, ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json();
  if (!response.ok || !payload.success) {
    const messages: Record<string, string> = {
      DUPLICATE: "این مسیر یا کلید قبلاً ثبت شده است.",
      REVISION_CONFLICT: "نسخهٔ جدیدتری وجود دارد. تغییرات خود را کپی کنید و صفحه را دوباره بارگیری کنید.",
      ROUTE_IN_USE: "ابتدا مستندات این مسیر را منتقل یا حذف کنید.",
      INVALID_INPUT: "ورودی‌ها را بررسی کنید.",
      INVALID_CONTENT: "ساختار محتوای سند معتبر نیست.",
    };
    throw new RequestError(messages[payload.error?.code] ?? "درخواست انجام نشد.", payload.error?.code ?? "UNKNOWN");
  }
  return payload.data;
}

export const routeQuery = { queryKey: ["routes"], queryFn: () => admin<DocumentationRoute[]>("routes") };
export const statusLabel = { draft: "پیش‌نویس", published: "منتشر شده", archived: "بایگانی شده" };
