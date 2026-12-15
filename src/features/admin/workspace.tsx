"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, LayoutDashboard, Route, Terminal, Plus, ChevronLeft } from "lucide-react";

const navigation = [
  { href: "/", title: "نمای کلی", icon: LayoutDashboard },
  { href: "/documents", title: "مستندات", icon: FileText },
  { href: "/routes", title: "مسیرها", icon: Route },
  { href: "/integration", title: "راهنمای API", icon: Terminal },
];

export function Workspace({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const section = navigation.find(({ href }) => href === path || (href !== "/" && path.startsWith(href + "/")));
  const editing = path.startsWith("/documents/");
  return <div className="shell">
    <a className="skip" href="#main">رفتن به محتوای اصلی</a>
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><BookOpen aria-hidden size={22} /></span>
        <span><strong dir="ltr">jamx-judline</strong><small>مدیریت مستندات</small></span>
      </Link>
      <nav aria-label="ناوبری اصلی">{navigation.map(({ href, title, icon: Icon }) =>
        <Link href={href} key={href} data-active={section?.href === href} aria-current={path === href ? "page" : undefined}>
          <Icon aria-hidden size={19} /><span>{title}</span>
        </Link>)}</nav>
    </aside>
    <div className="workspace">
      <header className="topbar"><nav aria-label="مسیر صفحه" className="breadcrumbs">
        <Link href="/">داشبورد</Link><ChevronLeft aria-hidden size={15} />
        {editing ? <><Link href="/documents">مستندات</Link><ChevronLeft aria-hidden size={15} /><span>{path.endsWith("/new") ? "سند جدید" : "ویرایش سند"}</span></> : <span>{section?.title}</span>}
      </nav>
      {!editing && path !== "/" && <Link className="action primary" href="/documents/new"><Plus aria-hidden size={17} /> سند جدید</Link>}</header>
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}
