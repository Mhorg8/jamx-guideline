import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { normalizeRoutePath } from "../src/lib/utils/route-path";
import { sanitizeDocumentHtml } from "../src/lib/content";

vi.mock("server-only", () => ({}));

const directory = mkdtempSync(join(tmpdir(), "dochub-test-"));
let database: typeof import("../src/lib/db");
const root = "http://localhost:3000/api/v1";
const request = (url: string, method = "GET", data?: unknown, origin?: string) =>
  new Request(root + url, { method, headers: { ...(data ? { "Content-Type": "application/json" } : {}), ...(origin ? { Origin: origin } : {}) }, body: data ? JSON.stringify(data) : undefined });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", join(directory, "test.sqlite"));
  vi.stubEnv("DOCUMENT_CONTENT_DIR", join(directory, "content"));
  vi.stubEnv("PUBLIC_API_ALLOWED_ORIGINS", "https://dashboard.example");
  database = await import("../src/lib/db");
  migrate(database.db, { migrationsFolder: "./drizzle" });
});

afterAll(() => {
  database?.sqlite.close();
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

test.each([
  ["wallet//transactions/", "/wallet/transactions"], ["/", "/"], ["wallet/%D8%A2", "/wallet/آ"],
])("normalizes %s", (path, normalized) => expect(normalizeRoutePath(path)).toBe(normalized));

test.each(["https://example.com/a", "/a/..", "/a?b", "/a/%zz", "/a\\b"])("rejects %s", (path) =>
  expect(() => normalizeRoutePath(path)).toThrow());

test("sanitizes HTML and link protocols", () => {
  const html = sanitizeDocumentHtml('<script>bad()</script><a href="javascript:bad()">label</a><img src="https://example.org/a.png" onerror="bad()"><p style="position:fixed;color:#fff">safe</p>');
  expect(html).toContain("label");
  expect(html).toContain("color:#fff");
  expect(html).not.toMatch(/script|onerror|position|bad\(/);
});

test("authenticated dashboard registration is idempotent and preserves the existing title", async () => {
  vi.stubEnv("DOCHUB_ROUTE_REGISTRATION_TOKEN", "test-token");
  const { POST } = await import("../app/api/v1/admin/routes/register/route");
  const registration = (path: string, displayName: string, token?: string) =>
    new Request(root + "/admin/routes/register", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify({ path, displayName }),
    });

  expect((await POST(registration("/reports", "Reports"))).status).toBe(401);
  const first = await POST(registration("/reports/", "Reports", "test-token"));
  const repeat = await POST(registration("/reports", "Changed title", "test-token"));
  expect(first.status).toBe(200);
  expect(await repeat.json()).toEqual(await first.json());
  expect(database.sqlite.prepare("SELECT count(*) AS total FROM documentation_routes WHERE path = ?").get("/reports"))
    .toEqual({ total: 1 });
});

test("routes, uniqueness, revisions, pagination and public lifecycle", async () => {
  const routes = await import("../app/api/v1/admin/routes/route");
  const route = await import("../app/api/v1/admin/routes/[id]/route");
  const docs = await import("../app/api/v1/admin/documents/route");
  const doc = await import("../app/api/v1/admin/documents/[id]/route");
  const publish = await import("../app/api/v1/admin/documents/[id]/publish/route");
  const archive = await import("../app/api/v1/admin/documents/[id]/archive/route");
  const published = await import("../app/api/v1/public/documents/route");
  const byKey = await import("../app/api/v1/public/documents/by-key/route");
  const feedback = await import("../app/api/v1/public/documents/feedback/route");
  const download = await import("../app/api/v1/admin/documents/[id]/download/route");

  const invalid = await routes.POST(request("/admin/routes", "POST", { path: "" }));
  expect(invalid.status).toBe(422);
  expect(await invalid.json()).toMatchObject({ success: false, error: { code: "INVALID_INPUT" } });
  const create = await routes.POST(request("/admin/routes", "POST", { path: "wallet/", displayName: "Wallet" }));
  expect(create.status).toBe(201);
  const { data: wallet } = await create.json();
  expect(wallet.path).toBe("/wallet");
  expect((await routes.POST(request("/admin/routes", "POST", { path: "/wallet", displayName: "Duplicate" }))).status).toBe(409);
  const { data: other } = await (await routes.POST(request("/admin/routes", "POST", { path: "/", displayName: "Home" }))).json();
  const input = {
    routeId: wallet.id, documentKey: "guide", title: "Guide", description: "Preserved", sortOrder: 3,
    contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "سلام" }] }] },
  };
  const created = await docs.POST(request("/admin/documents", "POST", input));
  expect(created.status).toBe(201);
  const { data: draft } = await created.json();
  expect(draft.contentHtml).toBe("<p>سلام</p>");
  const stored = database.sqlite.prepare("SELECT content_ref, content_json, content_html FROM documents WHERE id = ?").get(draft.id) as
    { content_ref: string; content_json: string; content_html: string };
  expect(stored).toMatchObject({ content_ref: expect.stringMatching(/^[a-f0-9]{64}$/), content_json: "", content_html: "" });
  expect(readFileSync(join(directory, "content", `${stored.content_ref}.json.gz`)).subarray(0, 2)).toEqual(Buffer.from([0x1f, 0x8b]));
  const attachment = await download.GET(request("/admin/documents/guide/download"), ctx(draft.id));
  expect(attachment.headers.get("content-disposition")).toBe('attachment; filename="guide.html"');
  expect(await attachment.text()).toContain("<p>سلام</p>");
  expect((await docs.POST(request("/admin/documents", "POST", input))).status).toBe(409);
  expect((await docs.POST(request("/admin/documents", "POST", { ...input, routeId: other.id }))).status).toBe(201);
  expect((await docs.POST(request("/admin/documents", "POST", { ...input, routeId: "7d02ce23-ce1e-49af-8d86-b6adccd58a1f" }))).status).toBe(404);
  expect((await route.DELETE(request("/admin/routes", "DELETE"), ctx(wallet.id))).status).toBe(409);

  const patch = await doc.PATCH(request("/admin/documents", "PATCH", {
    title: "Updated", revision: draft.revision, reviewOwner: "Content team", reviewDueOn: "2027-01-15",
  }), ctx(draft.id));
  expect(patch.status).toBe(200);
  expect(await patch.json()).toMatchObject({ success: true, data: { title: "Updated", revision: 2, documentKey: "guide", description: "Preserved", sortOrder: 3 } });
  expect((await doc.PATCH(request("/admin/documents", "PATCH", { title: "Stale", revision: 1 }), ctx(draft.id))).status).toBe(409);
  const search = await docs.GET(request("/admin/documents?search=dated"));
  expect((await search.json()).data.items).toEqual([expect.objectContaining({ id: draft.id })]);
  const page = await docs.GET(request("/admin/documents?page=2&pageSize=1"));
  expect(await page.json()).toMatchObject({ success: true, data: { items: [expect.not.objectContaining({ contentHtml: expect.anything() })], pagination: { total: 2, pageCount: 2, page: 2 } } });
  expect((await published.GET(request("/public/documents?route=/missing"))).status).toBe(404);
  const listRequest = request("/public/documents?route=/wallet", "GET", undefined, "https://dashboard.example");
  const keyRequest = request("/public/documents/by-key?route=/wallet&key=guide");
  expect((await byKey.GET(keyRequest)).status).toBe(404);
  expect(await (await published.GET(listRequest)).json()).toEqual({ success: true, data: [] });
  const vote = (helpful: boolean, origin = "https://dashboard.example") => feedback.POST(new Request(
    "https://docs.example/api/v1/public/documents/feedback",
    { method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ route: "/wallet", key: "guide", responseId: "9b7daf7f-4ec8-42cc-97f6-4838543e5b12", helpful }) },
  ));
  expect((await vote(true)).status).toBe(404);
  expect((await publish.POST(request("/admin/documents", "POST"), ctx(draft.id))).status).toBe(200);
  const visible = await published.GET(listRequest);
  expect(visible.headers.get("access-control-allow-origin")).toBe("https://dashboard.example");
  expect(visible.headers.get("cache-control")).toBe("no-store");
  expect((await visible.json()).data).toEqual([expect.objectContaining({ id: draft.id, documentKey: "guide" })]);
  const publishedBody = await (await byKey.GET(keyRequest)).json();
  expect(publishedBody).toMatchObject({ success: true, data: { title: "Updated", contentMarkdown: "سلام" } });
  expect(publishedBody.data).not.toHaveProperty("contentHtml");
  expect(publishedBody.data).not.toHaveProperty("reviewOwner");
  expect((await vote(true, "https://unlisted.example")).status).toBe(403);
  expect((await vote(true)).status).toBe(204);
  expect((await vote(false)).status).toBe(204);
  const details = await doc.GET(request("/admin/documents"), ctx(draft.id));
  expect(await details.json()).toMatchObject({ data: {
    reviewOwner: "Content team", reviewDueOn: "2027-01-15", feedback: { helpful: 0, unhelpful: 1 },
  } });
  expect(published.OPTIONS(request("/public/documents", "OPTIONS", undefined, "https://unlisted.example")).headers.has("access-control-allow-origin")).toBe(false);
  expect((await archive.POST(request("/admin/documents", "POST"), ctx(draft.id))).status).toBe(200);
  expect((await byKey.GET(keyRequest)).status).toBe(404);
  expect((await doc.DELETE(request("/admin/documents", "DELETE"), ctx(draft.id))).status).toBe(204);
  expect((await doc.GET(request("/admin/documents"), ctx(draft.id))).status).toBe(404);
  expect((await route.DELETE(request("/admin/routes", "DELETE"), ctx(wallet.id))).status).toBe(204);
});
