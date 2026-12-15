import Link from "next/link";
import { connection } from "next/server";
import { listDocuments, listRoutes } from "@/src/lib/documents";
import { statusLabel } from "@/src/features/admin/api";
import { ArrowLeft, CircleCheck, FilePenLine, FileText, Route, BookOpen, Plus, Clock3 } from "lucide-react";

export default async function Dashboard() {
  await connection();
  const query = { search: "", page: 1, pageSize: 6, sortBy: "updatedAt", sortOrder: "desc" } as const;
  const recent = listDocuments(query);
  const totals = [
    ["همه مستندات", recent.pagination.total, FileText, "/documents", "iris"],
    ["منتشر شده", listDocuments({ ...query, status: "published", pageSize: 1 }).pagination.total, CircleCheck, "/documents?status=published", "mint"],
    ["پیش‌نویس", listDocuments({ ...query, status: "draft", pageSize: 1 }).pagination.total, FilePenLine, "/documents?status=draft", "amber"],
    ["مسیرهای ثبت‌شده", listRoutes().length, Route, "/routes", "sky"],
  ] as const;
  return <>
    <header className="intro"><h1>نمای کلی</h1><p className="lead">وضعیت مستندات و آخرین تغییرات را در یک نگاه ببینید.</p></header>
    <section className="welcome">
      <div className="welcome-copy"><h2>مرکز مستندات</h2><p>برای هر مسیر داشبورد، راهنما بنویسید و آن را برای کاربران منتشر کنید.</p>
        <div className="bar"><Link className="action light" href="/documents/new"><Plus aria-hidden size={17} /> نوشتن سند</Link>
          <Link className="action glass" href="/routes">مشاهدهٔ مسیرها <ArrowLeft aria-hidden size={16} /></Link></div>
      </div>
      <div className="welcome-art" aria-hidden="true"><div className="art-grid" /><div className="art-sheet back" /><div className="art-sheet front"><BookOpen size={29} /><i/><i/><i/></div></div>
    </section>
    <section className="metrics" aria-label="آمار مستندات">{totals.map(([label, total, Icon, href, tone]) =>
      <Link className="metric-card" href={href} key={label}><span className="metric-icon" data-tone={tone}><Icon aria-hidden size={21} /></span>
        <ArrowLeft aria-hidden className="metric-arrow" size={16} /><strong className="metric">{total.toLocaleString("fa-IR")}</strong><span>{label}</span></Link>)}</section>
    <section className="panel activity"><div className="bar split section-title"><h2><Clock3 aria-hidden size={20} /> تغییرات اخیر</h2><Link className="action subtle" href="/documents">همهٔ مستندات <ArrowLeft aria-hidden size={16} /></Link></div>
      {recent.items.length === 0 ? <p>هنوز مستندی ثبت نشده است.</p> : <div className="table-wrap"><table>
        <thead><tr><th>عنوان</th><th>مسیر</th><th>وضعیت</th><th>آخرین تغییر</th></tr></thead>
        <tbody>{recent.items.map((row) => <tr key={row.id}><td><Link className="document-title" href={`/documents/${row.id}`}><FileText aria-hidden size={17} />{row.title}</Link></td>
          <td><bdi className="path-token">{row.routePath}</bdi></td><td><span className="badge" data-status={row.status}>{statusLabel[row.status]}</span></td>
          <td>{new Date(row.updatedAt).toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" })}</td></tr>)}</tbody>
      </table></div>}
    </section>
  </>;
}
