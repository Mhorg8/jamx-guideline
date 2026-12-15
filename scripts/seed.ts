import { createDocument, createRoute, listDocuments, listRoutes, transitionDocument } from "../src/lib/documents";

const wallet = listRoutes().find(({ path }) => path === "/wallet") ??
  createRoute({ path: "/wallet", displayName: "کیف پول", description: "راهنمای مدیریت موجودی و تراکنش‌ها" });
const existing = new Set(listDocuments({ route: wallet.path, search: "", page: 1, pageSize: 100, sortBy: "updatedAt", sortOrder: "desc" }).items.map((item) => item.documentKey));
const examples = [
  { key: "wallet-overview", title: "آشنایی با کیف پول", text: "در صفحه کیف پول، موجودی و تراکنش‌های اخیر را مشاهده کنید.", publish: true },
  { key: "withdrawal-guide", title: "راهنمای برداشت", text: "از صفحه کیف پول، گزینه برداشت را انتخاب کنید و جزئیات درخواست را بررسی کنید.", publish: true },
  { key: "deposit-guide", title: "راهنمای واریز", text: "برای افزایش موجودی، گزینه واریز را انتخاب کنید.", publish: false },
];
for (const example of examples) {
  if (existing.has(example.key)) continue;
  const document = createDocument({
    routeId: wallet.id, documentKey: example.key, title: example.title, description: "", sortOrder: 0,
    contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: example.text }] }] },
  });
  if (example.publish) transitionDocument(document.id, "published");
}
