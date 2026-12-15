export class InvalidRoutePathError extends Error {}
export function normalizeRoutePath(input: string): string {
  if (typeof input !== "string" || !input.trim()) throw new InvalidRoutePathError("مسیر الزامی است");
  let value = input.trim();
  try { value = decodeURIComponent(value); } catch { throw new InvalidRoutePathError("کدگذاری مسیر نامعتبر است"); }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) || /[? #%\\\p{Cc}]/u.test(value)) throw new InvalidRoutePathError("فقط مسیر URL بدون دامنه، query یا fragment مجاز است");
  value = `/${value.normalize("NFC")}`.replace(/\/{2,}/g, "/");
  if (value.length > 1) value = value.replace(/\/+$/, "");
  if (value.length > 500 || value.split("/").some((part) => part === "." || part === "..")) throw new InvalidRoutePathError("مسیر نامعتبر است");
  return value;
}
