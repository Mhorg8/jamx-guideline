import type { Metadata } from "next";
import { Providers } from "@/src/features/admin/providers";
import { Workspace } from "@/src/features/admin/workspace";
import { iranYekan } from "@/public/fonts";
import "./globals.css";

export const metadata: Metadata = { title: "jamx-judline · مدیریت مستندات", description: "مرکز مدیریت راهنماهای داشبورد" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fa" dir="rtl" className={iranYekan.variable}><body>
    <Providers><Workspace>{children}</Workspace></Providers>
  </body></html>;
}
