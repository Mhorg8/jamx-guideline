import { CopyExample } from "@/src/features/admin/copy-example";

const list = `const guides = await client.getDocumentsByRoute("/wallet");`;
const single = `import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

try {
  const guide = await client.getDocumentByKey("/wallet", "withdrawal-guide");
  return <article dir="auto">
    <Markdown skipHtml remarkPlugins={[remarkGfm]}>{guide.contentMarkdown}</Markdown>
  </article>;
} catch (error) {
  if (error instanceof DocHubError && error.status === 404) return null;
  throw error;
}`;

export default function Page() {
  const origin = process.env.DOCHUB_PUBLIC_ORIGIN ?? "http://localhost:3000";
  const example = `const client = createDocHubClient(${JSON.stringify(origin)});`;
  return <><h1>راهنمای API</h1><p className="lead">برای دسترسی به راهنماهای منتشرشده، از نشانی DocHub و مسیر داشبورد استفاده کنید.</p>
    <CopyExample title="اتصال کلاینت" code={example} />
    <CopyExample title="همه راهنماهای یک مسیر" code={list} />
    <CopyExample title="نمایش یک راهنما و مدیریت خطای ۴۰۴" code={single} />
    <CopyExample title="نمونه درخواست HTTP" code={`curl --get --data-urlencode "route=/wallet" "${origin}/api/v1/public/documents"\ncurl --get --data-urlencode "route=/wallet" --data-urlencode "key=withdrawal-guide" "${origin}/api/v1/public/documents/by-key"`} />
  </>;
}
