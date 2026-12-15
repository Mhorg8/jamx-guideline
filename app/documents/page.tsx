import Link from "next/link";
import { DocumentsScreen } from "@/src/features/admin/documents-screen";
export default async function Page({ searchParams }: { searchParams: Promise<{ route?: string; status?: string }> }) {
  const { route, status } = await searchParams;
  const initialStatus = status === "draft" || status === "published" || status === "archived" ? status : "";
  return <><header className="intro bar split"><div><h1>مستندات</h1><p className="lead">سندها را پیدا کنید، ویرایش کنید و وضعیت انتشارشان را مدیریت کنید.</p></div><Link className="action subtle" href="/routes">مدیریت مسیرها</Link></header><DocumentsScreen key={JSON.stringify([route, initialStatus])} initialRoute={typeof route === "string" ? route : ""} initialStatus={initialStatus} /></>;
}
