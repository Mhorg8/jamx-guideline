"use client";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@heroui/react";
import Link from "next/link";
import { admin, routeQuery } from "./api";
import { ArrowLeft, Plus, Route } from "lucide-react";
import { ConfirmDialog } from "./confirm-dialog";

type Fields = { path: string; displayName: string; description: string };
const empty = { path: "", displayName: "", description: "" };

export function RoutesScreen() {
  const { data, isPending, isError, refetch } = useQuery(routeQuery);
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<{ id: string; path: string }>();
  const [notice, setNotice] = useState("");
  const { register, handleSubmit, reset, setFocus } = useForm<Fields>({ defaultValues: empty });
  const formRef = useRef<HTMLFormElement>(null);
  function showForm() {
    setFormOpen(true);
    requestAnimationFrame(() => { formRef.current?.scrollIntoView({ block: "nearest" }); setFocus("path"); });
  }
  const change = useMutation({
    mutationFn: ({ target, method, fields }: { target?: string; method: string; fields?: Fields }) =>
      admin(target ? `routes/${target}` : "routes", method, fields),
    onSuccess: async () => {
      setEditing(undefined);
      setFormOpen(false);
      setToDelete(undefined);
      reset(empty);
      setNotice("تغییرات ثبت شد.");
      await Promise.all([client.invalidateQueries({ queryKey: ["routes"] }), client.invalidateQueries({ queryKey: ["documents"] })]);
    },
  });
  const visible = data?.filter((item) => `${item.path} ${item.displayName} ${item.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    {formOpen && <form ref={formRef} className="panel" onSubmit={handleSubmit((fields) => change.mutate({ target: editing, method: editing ? "PATCH" : "POST", fields }))}>
      <h2>{editing ? "ویرایش مسیر" : "افزودن مسیر"}</h2>
      <div className="fields">
        <label>مسیر<input dir="ltr" placeholder="/wallet" required maxLength={500} {...register("path")} /></label>
        <label>نام نمایشی<input required maxLength={120} {...register("displayName")} /></label>
        <label>توضیحات<input maxLength={1000} {...register("description")} /></label>
      </div>
      <div className="bar"><Button type="submit" isDisabled={change.isPending}>ذخیره مسیر</Button>
        <Button type="button" variant="secondary" onPress={() => { setFormOpen(false); setEditing(undefined); reset(empty); }}>انصراف</Button></div>
      {change.error && <p className="error" role="alert">{change.error.message}</p>}
    </form>}
    <section className="panel list-controls" aria-label="فهرست مسیرها">
      <div className="bar split route-filters"><label>جستجوی مسیر<input type="search" placeholder="نام یا مسیر، مانند /wallet" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <Button onPress={() => { change.reset(); setEditing(undefined); reset(empty); showForm(); }}><Plus aria-hidden size={17}/> مسیر جدید</Button>
      </div>
      {notice && <p className="result-meta" role="status">{notice}</p>}
      {!formOpen && !toDelete && change.error && <p className="error" role="alert">{change.error.message}</p>}
      {isPending && <div className="skeleton" role="status">در حال بارگیری مسیرها…</div>}
      {isError && <p role="alert">بارگیری مسیرها ناموفق بود. <Button onPress={() => void refetch()}>تلاش مجدد</Button></p>}
      {visible?.length === 0 && <div className="empty-state"><Route aria-hidden size={28}/><strong>مسیری یافت نشد</strong>{search && <Button variant="secondary" onPress={() => setSearch("")}>پاک کردن جستجو</Button>}</div>}
      {!!visible?.length && <div className="table-wrap"><table><thead><tr><th>نام</th><th>مسیر</th><th>عملیات</th></tr></thead>
        <tbody>{visible.map((row) => <tr key={row.id}><td><strong>{row.displayName}</strong>{row.description && <div className="muted">{row.description}</div>}</td><td><bdi className="path-token">{row.path}</bdi></td><td><div className="bar">
          <Link className="action subtle" href={`/documents?route=${encodeURIComponent(row.path)}`}>مستندات مسیر <ArrowLeft aria-hidden size={15}/></Link>
          <Button variant="secondary" onPress={() => { change.reset(); setEditing(row.id); reset({ path: row.path, displayName: row.displayName, description: row.description }); showForm(); }}>ویرایش</Button>
          <Button variant="danger" isDisabled={change.isPending} onPress={() => { change.reset(); setToDelete(row); }}>حذف</Button>
        </div></td></tr>)}</tbody></table></div>}
    </section>
    {toDelete && <ConfirmDialog title="حذف مسیر" confirmLabel="حذف مسیر" busy={change.isPending} error={change.error?.message}
      onCancel={() => { change.reset(); setToDelete(undefined); }}
      onConfirm={() => change.mutate({ target: toDelete.id, method: "DELETE" })}>
      <p>مسیر <bdi>{toDelete.path}</bdi> حذف می‌شود. مسیر دارای مستند باید ابتدا خالی شود.</p>
    </ConfirmDialog>}
  </>;
}
