"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createDocHubClient, DocHubError } from "./dochub-client";

export function ActionHelp({ docHubUrl, route, documentKey, label }: {
  docHubUrl: string; route: string; documentKey: string; label: string;
}) {
  const [open, setOpen] = useState(false);
  return <details onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>{label}</summary>
    {open && <HelpPanel docHubUrl={docHubUrl} route={route} documentKey={documentKey} />}
  </details>;
}

export function HelpPanel({ docHubUrl, route, documentKey }: { docHubUrl: string; route: string; documentKey?: string }) {
  const client = createDocHubClient(docHubUrl);
  const [selectedKey, setKey] = useState("");
  const key = documentKey ?? selectedKey;
  const list = useQuery({
    queryKey: ["dochub", docHubUrl, route],
    queryFn: ({ signal }) => client.getDocumentsByRoute(route, signal),
    enabled: !documentKey,
  });
  const document = useQuery({
    queryKey: ["dochub", docHubUrl, route, key],
    queryFn: ({ signal }) => client.getDocumentByKey(route, key, signal),
    enabled: Boolean(key),
    retry: (count, error) => !(error instanceof DocHubError && error.status === 404) && count < 2,
  });
  return <section dir="rtl" aria-label="راهنما">
    {!documentKey && list.isPending && <p role="status">در حال بارگیری راهنماها…</p>}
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
      <Markdown skipHtml remarkPlugins={[remarkGfm]}>{document.data.contentMarkdown}</Markdown>
      <FeedbackButtons key={document.data.id} client={client} route={route} documentKey={key} />
    </article>}
  </section>;
}

function FeedbackButtons({ client, route, documentKey }: {
  client: ReturnType<typeof createDocHubClient>; route: string; documentKey: string;
}) {
  const [selectedVote, setSelectedVote] = useState<boolean>();
  const feedback = useMutation({
    mutationFn: (helpful: boolean) => {
      const storageKey = `jamx-doc-feedback:${route}:${documentKey}`;
      let responseId = window.localStorage.getItem(storageKey);
      if (!responseId) {
        responseId = crypto.randomUUID();
        window.localStorage.setItem(storageKey, responseId);
      }
      return client.submitFeedback(route, documentKey, responseId, helpful);
    },
    onSuccess: (_data, helpful) => setSelectedVote(helpful),
  });
  return <div aria-label="بازخورد راهنما" role="group">
    <p>این راهنما مفید بود؟</p>
    <button type="button" disabled={feedback.isPending} aria-pressed={selectedVote === true} onClick={() => feedback.mutate(true)}>بله</button>
    <button type="button" disabled={feedback.isPending} aria-pressed={selectedVote === false} onClick={() => feedback.mutate(false)}>خیر</button>
    {feedback.isSuccess && <p role="status">بازخورد ثبت شد.</p>}
    {feedback.isError && <p role="alert">ثبت بازخورد ناموفق بود. دوباره تلاش کنید.</p>}
  </div>;
}
