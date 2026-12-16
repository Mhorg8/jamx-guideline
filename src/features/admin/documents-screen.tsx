"use client";
import { useDeferredValue, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@heroui/react";
import Link from "next/link";
import { Download } from "lucide-react";
import { admin, routeQuery, statusLabel, type DocumentPage } from "./api";
import { ConfirmDialog } from "./confirm-dialog";

export function DocumentsScreen({ initialRoute, initialStatus }: { initialRoute: string; initialStatus: string }) {
  const [search, setSearch] = useState("");
  const [route, setRoute] = useState(initialRoute);
  const [status, setStatus] = useState(initialStatus);
  const [sort, setSort] = useState("updatedAt:desc");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<{ id: string; title: string }>();
  const deferredSearch = useDeferredValue(search);
  const [sortBy, sortOrder] = sort.split(":");
  const params = new URLSearchParams({ search: deferredSearch, page: String(page), sortBy, sortOrder });
  if (route) params.set("route", route);
  if (status) params.set("status", status);
  const routes = useQuery(routeQuery);
  const documents = useQuery({
    queryKey: ["documents", params.toString()],
    queryFn: () => admin<DocumentPage>(`documents?${params}`),
    placeholderData: keepPreviousData,
  });
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "publish" | "archive" | "delete" }) =>
      action === "delete" ? admin(`documents/${id}`, "DELETE") : admin(`documents/${id}/${action}`, "POST"),
    onSuccess: async (_data, variables) => {
      if (variables.action === "delete") setToDelete(undefined);
      await client.invalidateQueries({ queryKey: ["documents"] });
    },
  });
  const total = documents.data?.pagination.pageCount ?? 0;
  return <section className="panel list-controls" aria-label="فهرست مستندات">
    <div className="fields filters">
      <label>جستجوی مستند<input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      <label>مسیر<select value={route} onChange={(event) => { setRoute(event.target.value); setPage(1); }}><option value="">همه مسیرها</option>
        {route && !routes.data?.some(({ path }) => path === route) && <option value={route}>{route}</option>}
        {routes.data?.map((row) => <option key={row.id} value={row.path}>{row.displayName}</option>)}</select></label>
      <label>وضعیت<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">همه وضعیت‌ها</option>
        {Object.entries(statusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>ترتیب<select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
        <option value="updatedAt:desc">آخرین تغییر</option><option value="createdAt:desc">جدیدترین</option>
        <option value="title:asc">عنوان</option><option value="sortOrder:asc">ترتیب نمایش</option></select></label>
    </div>
    {routes.isError && <p className="error" role="alert">فهرست مسیرها بارگیری نشد.</p>}
    {documents.isPending && <div className="skeleton" role="status">در حال بارگیری مستندات…</div>}
    {documents.isError && <p role="alert">بارگیری مستندات ناموفق بود. <Button onPress={() => void documents.refetch()}>تلاش مجدد</Button></p>}
    {!toDelete && change.error && <p className="error" role="alert">{change.error.message}</p>}
    {change.isSuccess && <p role="status">تغییر ثبت شد.</p>}
    {documents.data && <p className="result-meta" role="status">{documents.isFetching ? "در حال به‌روزرسانی…" : `${documents.data.pagination.total.toLocaleString("fa-IR")} مستند`}</p>}
    {documents.data?.items.length === 0 && <div className="empty-state"><strong>مستندی یافت نشد</strong>
      {(search || route || status) ? <Button variant="secondary" onPress={() => { setSearch(""); setRoute(""); setStatus(""); setPage(1); }}>پاک کردن فیلترها</Button> : <Link className="action primary" href="/documents/new">نوشتن اولین سند</Link>}
    </div>}
    {!!documents.data?.items.length && <div className="table-wrap"><table><thead><tr><th>عنوان و کلید</th><th>مسیر</th><th>وضعیت</th><th>بازبینی</th><th>عملیات</th></tr></thead><tbody>
      {documents.data.items.map((row) => <tr key={row.id}>
        <td><Link className="document-title" href={`/documents/${row.id}`}>{row.title}</Link><bdi className="muted">{row.documentKey}</bdi></td>
        <td><bdi className="path-token">{row.routePath}</bdi></td><td><span className="badge" data-status={row.status}>{statusLabel[row.status]}</span></td>
        <td>{row.reviewOwner && <div>{row.reviewOwner}</div>}{row.reviewDueOn ? <time dateTime={row.reviewDueOn}>
          {new Date(`${row.reviewDueOn}T00:00:00Z`).toLocaleDateString("fa-IR", { timeZone: "UTC" })}
          {row.reviewDueOn < new Date().toISOString().slice(0, 10) && <span className="error"> · موعد گذشته</span>}
        </time> : <span className="muted">بدون موعد</span>}</td>
        <td><div className="bar">
          <a className="action subtle" aria-label={`دانلود HTML «${row.title}»`} href={`/api/v1/admin/documents/${row.id}/download`} download><Download aria-hidden size={15}/> دانلود</a>
          {row.status !== "published" && <Button variant="secondary" isDisabled={change.isPending} onPress={() => change.mutate({ id: row.id, action: "publish" })}>انتشار</Button>}
          {row.status !== "archived" && <Button variant="secondary" isDisabled={change.isPending} onPress={() => change.mutate({ id: row.id, action: "archive" })}>بایگانی</Button>}
          <Button variant="danger" isDisabled={change.isPending} onPress={() => { change.reset(); setToDelete(row); }}>حذف</Button>
        </div></td>
      </tr>)}
    </tbody></table></div>}
    {(total > 1 || page > 1) && <div className="bar" aria-label="صفحه‌بندی"><Button variant="secondary" isDisabled={page <= 1} onPress={() => setPage(page - 1)}>قبلی</Button>
      <span>{page.toLocaleString("fa-IR")} / {total.toLocaleString("fa-IR")}</span><Button variant="secondary" isDisabled={page >= total} onPress={() => setPage(page + 1)}>بعدی</Button></div>}
    {toDelete && <ConfirmDialog title="حذف مستند" confirmLabel="حذف مستند" busy={change.isPending} error={change.error?.message}
      onCancel={() => { change.reset(); setToDelete(undefined); }} onConfirm={() => change.mutate({ id: toDelete.id, action: "delete" })}>
      <p>«{toDelete.title}» برای همیشه حذف می‌شود. در صورت انتشار، از API عمومی هم حذف خواهد شد.</p>
    </ConfirmDialog>}
  </section>;
}
