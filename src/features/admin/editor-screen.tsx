"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { Button, Modal } from "@heroui/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { JSONContent } from "@tiptap/core";
import { admin, RequestError, routeQuery, statusLabel, type AdminDocument } from "./api";
import { suggestKey } from "./suggest-key";
import { ConfirmDialog } from "./confirm-dialog";
import { ArrowRight, CheckCircle2, CircleAlert, Download, Eye, Save, Send } from "lucide-react";

const RichEditor = dynamic(() => import("./rich-editor"), { ssr: false, loading: () => <div className="skeleton" role="status">در حال بارگیری ویرایشگر…</div> });
const emptyDocument: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
type Fields = { routeId: string; documentKey: string; title: string; description: string; sortOrder: number; reviewOwner: string; reviewDueOn: string };

export function EditorScreen({ id }: { id?: string }) {
  const document = useQuery({ queryKey: ["document", id], queryFn: () => admin<AdminDocument>(`documents/${id}`), enabled: !!id, refetchOnWindowFocus: false });
  if (id && document.isPending) return <div className="skeleton" role="status">در حال بارگیری مستند…</div>;
  if (id && document.isError) return <p className="error" role="alert">{document.error.message} <Button onPress={() => void document.refetch()}>تلاش مجدد</Button></p>;
  return <EditorForm key={id ?? "new"} initial={document.data} />;
}

function EditorForm({ initial }: { initial?: AdminDocument }) {
  const router = useRouter();
  const client = useQueryClient();
  const routes = useQuery(routeQuery);
  const { control, register, getValues, setValue } = useForm<Fields>({ defaultValues: {
    routeId: initial?.routeId ?? "", title: initial?.title ?? "", documentKey: initial?.documentKey ?? "",
    description: initial?.description ?? "", sortOrder: initial?.sortOrder ?? 0,
    reviewOwner: initial?.reviewOwner ?? "", reviewDueOn: initial?.reviewDueOn ?? "",
  } });
  const fields = useWatch({ control });
  const [content, setContent] = useState<JSONContent>(() => initial ? JSON.parse(initial.contentJson) : emptyDocument);
  const [record, setRecord] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify({ ...getValues(), contentJson: content }));
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string>();
  const manuallyKeyed = useRef(Boolean(initial));
  const saving = useRef(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const snapshot = JSON.stringify({ ...fields, contentJson: content });
  const dirty = saved !== snapshot;
  const valid = Boolean(fields.routeId && fields.title?.trim() && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.documentKey ?? "") && Number.isInteger(fields.sortOrder));

  const save = useCallback(async (action?: "publish" | "archive") => {
    if (saving.current || !valid || conflict) return;
    saving.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let updated = record;
      if (!updated || dirty) {
        const values = JSON.parse(snapshot);
        const payload = { ...values, reviewDueOn: values.reviewDueOn || null };
        updated = updated
          ? await admin<AdminDocument>(`documents/${updated.id}`, "PATCH", { ...payload, revision: updated.revision })
          : await admin<AdminDocument>("documents", "POST", payload);
        setRecord(updated);
        setSaved(snapshot);
      }
      if (action) {
        updated = await admin<AdminDocument>(`documents/${updated.id}/${action}`, "POST");
        setRecord(updated);
        setNotice(action === "publish" ? "مستند منتشر شد." : "مستند بایگانی شد.");
      }
      client.setQueryData<AdminDocument>(["document", updated.id], (previous) => ({
        ...updated,
        feedback: previous?.feedback,
      }));
      void client.invalidateQueries({ queryKey: ["documents"] });
      if (!initial) window.history.replaceState(null, "", `/documents/${updated.id}`);
      router.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "ذخیره ناموفق بود.");
      if (problem instanceof RequestError && problem.code === "REVISION_CONFLICT") setConflict(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }, [client, conflict, dirty, initial, record, router, snapshot, valid]);

  useEffect(() => {
    if (!record || !dirty || !valid || error || busy) return;
    const timer = window.setTimeout(() => void save(), 950);
    return () => window.clearTimeout(timer);
  }, [record, dirty, valid, error, busy, save]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const { onChange: titleChange, ...titleInput } = register("title");
  const { onChange: keyChange, ...keyInput } = register("documentKey");
  return <>
    <div className="bar split editor-meta"><Link className="action subtle" href="/documents" onClick={(event) => {
      if (dirty) { event.preventDefault(); setConfirmExit(true); }
    }}><ArrowRight aria-hidden size={16}/> مستندات</Link><div className="bar">
      {record && <a className="action subtle" href={`/api/v1/admin/documents/${record.id}/download`} download title="دانلود آخرین نسخهٔ ذخیره‌شده"><Download aria-hidden size={16}/> دانلود HTML</a>}
      <span role="status" className="badge" data-status={!busy && !dirty && record ? record.status : undefined}>{busy ? "در حال ذخیره…" : error ? "ذخیره ناموفق" : dirty ? "تغییرات ذخیره نشده" : record ? statusLabel[record.status] + " · ذخیره شده" : "پیش‌نویس جدید"}</span>
    </div></div>
    <form className="panel" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h2>مشخصات سند</h2>
      <div className="fields editor-fields">
        <label>مسیر<select required {...register("routeId")}><option value="">انتخاب مسیر</option>
          {routes.data?.map((row) => <option key={row.id} value={row.id}>{row.displayName} · {row.path}</option>)}</select></label>
        <label>عنوان<input required maxLength={200} {...titleInput} onChange={(event) => {
          void titleChange(event);
          if (!manuallyKeyed.current) {
            setValue("documentKey", suggestKey(event.target.value));
          }
        }} /></label>
        <label>کلید مستند<input dir="ltr" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" {...keyInput} onChange={(event) => {
          manuallyKeyed.current = true;
          void keyChange(event);
        }} /><small>شناسهٔ ثابت برای دریافت سند از API</small></label>
      </div>
      <details className="editor-more"><summary>توضیحات و ترتیب نمایش</summary><div className="fields">
        <label>توضیحات<input maxLength={1000} {...register("description")} /></label>
        <label>ترتیب نمایش<input type="number" min={-100000} max={100000} {...register("sortOrder", { valueAsNumber: true })} /></label>
      </div></details>
      <details className="editor-more"><summary>مسئول و تاریخ بازبینی</summary><div className="fields">
        <label>مسئول محتوا<input maxLength={120} {...register("reviewOwner")} /></label>
        <label>تاریخ بازبینی (میلادی)<input type="date" {...register("reviewDueOn")} /></label>
      </div>
      {initial?.feedback && <p>بازخورد خوانندگان: {initial.feedback.helpful.toLocaleString("fa-IR")} مفید، {initial.feedback.unhelpful.toLocaleString("fa-IR")} غیرمفید</p>}
      </details>
      {routes.isError && <p className="error" role="alert">بارگیری مسیرها ناموفق بود.</p>}
      {routes.data?.length === 0 && <p>برای ساخت مستند، ابتدا <Link href="/routes">یک مسیر ثبت کنید</Link>.</p>}
      <RichEditor initialContent={content} onUpdate={setContent} />
      <div className="bar editor-actions">
        <Button type="button" isDisabled={busy || !valid || conflict} onPress={() => void save("publish")}><Send aria-hidden size={16}/> انتشار</Button>
        <Button type="submit" variant="secondary" isDisabled={busy || !valid || conflict}><Save aria-hidden size={16}/>{record?.status === "published" ? "ذخیره تغییرات" : "ذخیره مستند"}</Button>
        {record?.status === "published" && <Button type="button" variant="secondary" isDisabled={busy || conflict} onPress={() => void save("archive")}>بایگانی</Button>}
        <Button type="button" variant="secondary" isDisabled={loadingPreview} onPress={async () => {
          setLoadingPreview(true);
          try { setPreview(await admin<string>("preview", "POST", { contentJson: content })); }
          catch (problem) { setError(problem instanceof Error ? problem.message : "پیش‌نمایش ناموفق بود."); }
          finally { setLoadingPreview(false); }
        }}><Eye aria-hidden size={16}/>{loadingPreview ? "در حال آماده‌سازی…" : "پیش‌نمایش"}</Button>
      </div>
      {error && <p role="alert" className="bar error"><CircleAlert aria-hidden size={17}/>{error}</p>}
      {notice && <p role="status" className="bar"><CheckCircle2 aria-hidden size={17}/>{notice}</p>}
    </form>
    {preview !== undefined && <Modal>
      <Modal.Backdrop isOpen onOpenChange={(open) => { if (!open) setPreview(undefined); }}>
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog>
            <Modal.Header><Modal.Heading>{fields.title || "پیش‌نمایش مستند"}</Modal.Heading></Modal.Header>
            <Modal.Body><article className="article" dir="auto" dangerouslySetInnerHTML={{ __html: preview }} /></Modal.Body>
            <Modal.Footer><Button slot="close" variant="secondary">بستن پیش‌نمایش</Button></Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>}
    {confirmExit && <ConfirmDialog title="خروج از ویرایشگر" confirmLabel="خروج" onCancel={() => setConfirmExit(false)} onConfirm={() => router.push("/documents")}>
      <p>تغییرات ذخیره‌نشده ممکن است از دست بروند.</p>
    </ConfirmDialog>}
  </>;
}
