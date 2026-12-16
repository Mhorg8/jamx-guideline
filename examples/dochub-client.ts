export type PublishedDocumentSummary = {
  id: string;
  routePath: string;
  documentKey: string;
  title: string;
  description: string;
  updatedAt: string;
  publishedAt: string;
};
export type PublishedDocument = PublishedDocumentSummary & { contentMarkdown: string };
type Result<T> = { success: true; data: T } | { success: false; error: { code: string; message: string } };

export class DocHubError extends Error {
  constructor(message: string, public readonly code: string, public readonly status: number) {
    super(message);
  }
}

export function createDocHubClient(baseUrl: string) {
  const origin = new URL(baseUrl).origin;
  async function get<T>(endpoint: string, query: Record<string, string>, signal?: AbortSignal): Promise<T> {
    const url = new URL(`/api/v1/public/${endpoint}`, origin);
    url.search = new URLSearchParams(query).toString();
    const response = await fetch(url, { signal, cache: "no-store" });
    const result = await response.json() as Result<T>;
    if (!result.success) throw new DocHubError(result.error.message, result.error.code, response.status);
    if (!response.ok) throw new DocHubError("Unexpected response from DocHub", "HTTP_ERROR", response.status);
    return result.data;
  }
  return {
    getDocumentsByRoute: (routePath: string, signal?: AbortSignal) =>
      get<PublishedDocumentSummary[]>("documents", { route: routePath }, signal),
    getDocumentByKey: (routePath: string, documentKey: string, signal?: AbortSignal) =>
      get<PublishedDocument>("documents/by-key", { route: routePath, key: documentKey }, signal),
    async submitFeedback(route: string, key: string, responseId: string, helpful: boolean) {
      const response = await fetch(new URL("/api/v1/public/documents/feedback", origin), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ route, key, responseId, helpful }),
      });
      if (!response.ok) throw new DocHubError("Could not save feedback", "FEEDBACK_FAILED", response.status);
    },
  };
}
