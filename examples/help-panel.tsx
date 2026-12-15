"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createDocHubClient, DocHubError } from "./dochub-client";

export function HelpPanel({ docHubUrl, route }: { docHubUrl: string; route: string }) {
  const client = createDocHubClient(docHubUrl);
  const [key, setKey] = useState("");
  const list = useQuery({
    queryKey: ["dochub", docHubUrl, route],
    queryFn: ({ signal }) => client.getDocumentsByRoute(route, signal),
  });
  const document = useQuery({
    queryKey: ["dochub", docHubUrl, route, key],
    queryFn: ({ signal }) => client.getDocumentByKey(route, key, signal),
    enabled: Boolean(key),
    retry: (count, error) => !(error instanceof DocHubError && error.status === 404) && count < 2,
  });
  return <section dir="rtl" aria-label="راهنما">
    {list.isPending && <p role="status">در حال بارگیری راهنماها…</p>}
    {list.isError && <p role="alert">فهرست راهنماها در دسترس نیست.</p>}
    {list.data?.length === 0 && <p>برای این صفحه راهنمایی منتشر نشده است.</p>}
    <ul>{list.data?.map((item) => <li key={item.id}>
      <button type="button" aria-pressed={key === item.documentKey} onClick={() => setKey(item.documentKey)}>{item.title}</button>
    </li>)}</ul>
    {key && document.isPending && <p role="status">در حال بارگیری مستند…</p>}
    {document.isError && <p role="alert">{document.error instanceof DocHubError && document.error.status === 404
      ? "این راهنما دیگر در دسترس نیست." : "بارگیری راهنما ناموفق بود."}</p>}
    {document.data && <article dir="auto">
      <h2>{document.data.title}</h2>
      {/* Only render the server-sanitized HTML from your configured DocHub deployment. */}
      <div dangerouslySetInnerHTML={{ __html: document.data.contentHtml }} />
    </article>}
  </section>;
}
