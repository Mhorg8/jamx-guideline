# jamx-judline

[AI development handoff](docs/ai-context.md)

jamx-judline is a Persian RTL administration app for route-specific help content. A dashboard can fetch public document summaries for an exact route, then load one document by its stable key.

## Local setup

Use Node.js 24 and npm. The SQLite driver is a native package. Use the same Node major version for installation and execution, and install the platform's native build tools if npm needs to build the driver from source.

```powershell
npm ci
Copy-Item .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). The idempotent demo seed creates `/wallet` with published overview and withdrawal guides and a draft deposit guide. The database and uploads default to the ignored `data/` directory.

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Path to the SQLite file, relative to the application working directory or absolute. |
| `UPLOAD_DIR` | Local directory for uploaded images. |
| `DOCUMENT_CONTENT_DIR` | Local directory for gzip-compressed rich document bodies. |
| `MAX_UPLOAD_BYTES` | Maximum upload size. Defaults to 5 MiB, capped at 20 MiB. |
| `PUBLIC_API_ALLOWED_ORIGINS` | Comma-separated exact browser origins, with scheme and optional port and without trailing slash. Empty disables cross-origin browser access. |
| `DOCHUB_PUBLIC_ORIGIN` | Deployment origin used to resolve uploaded image URLs in public HTML. Set it explicitly behind a proxy. |

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

Use `npm run db:generate` after changing the Drizzle schema. Review and commit the generated SQL and metadata, then apply them with `npm run db:migrate`. Tests migrate a dedicated temporary database and never touch deployment data.

## Deployment

Run `npm ci`, set the environment variables, apply migrations with `npm run db:migrate`, build with `npm run build`, then serve with `npm run start`. Mount persistent writable storage for SQLite, its WAL sidecars, uploads, and compressed bodies. Back up the database, body directory, and uploads together. File-based SQLite needs a persistent Node.js host. Ephemeral serverless filesystems require different persistence. For multiple app instances, keep body and media storage shared and durable.

Upgrading an existing database moves rich JSON and HTML into compressed files and clears the old inline copies. Stop writes and take a backup before upgrading. SQLite reuses freed pages. Its file size may remain unchanged until a separately scheduled `VACUUM`. Content files are immutable and deduplicated. Unreferenced files from old revisions are retained; only prune them offline after comparing references and taking a backup.

Authentication is out of scope. Restrict the administration UI and all `/api/v1/admin/*` endpoints to a trusted network or VPN at the reverse proxy. Publish only GET and OPTIONS for the public API when external access is needed. CORS controls browser response access and provides no authorization. Images are served at unguessable public URLs as soon as uploaded and should only contain material intended for public display.

## REST API

### Register dashboard pages on visit

Set the same private `DOCHUB_ROUTE_REGISTRATION_TOKEN` in both services. Set `DOCHUB_URL` to the guideline service origin on the dashboard server. Copy [the server-side registration helper](examples/register-dashboard-route.ts) to the dashboard and call it from an authenticated server page using the title and canonical path for that page.

```ts
await registerDashboardRoute("/wallet", "کیف پول");
```

For dynamic pages, use a stable route such as `/users/[id]` and use the same path for help lookup. The first visit creates the row. Later visits reuse it and preserve the title and description saved by an editor. The bearer token is server-only.

Successful requests return `{ "success": true, "data": ... }`. Errors return `{ "success": false, "error": { "code": "...", "message": "..." } }` with optional validation details. Creation returns 201, deletion returns 204, invalid JSON returns 400, invalid fields return 422, missing resources return 404, and uniqueness or revision conflicts return 409.

| Method and path (under `/api/v1`) | Purpose |
| --- | --- |
| GET `/admin/routes` | List routes. |
| POST `/admin/routes/register` | Register one dashboard page by `path` and `displayName`. Requires a server-to-server bearer token. Existing rows are returned unchanged. |
| POST `/admin/routes` | Create with `path`, `displayName`, optional `description`. |
| PATCH / DELETE `/admin/routes/:id` | Edit a route or delete an empty route. Move or delete its documents first. |
| GET `/admin/documents` | Paginated list. Supports `route`, `search`, `status`, `page`, `pageSize` (maximum 100), `sortBy` and `sortOrder`. |
| POST `/admin/documents` | Create a draft with `routeId`, `documentKey`, `title`, `contentJson`, optional `description` and `sortOrder`. |
| GET / PATCH / DELETE `/admin/documents/:id` | Load, edit or delete. A PATCH requires the current integer `revision`. |
| GET `/admin/documents/:id/download` | Download the last saved revision as a UTF-8 RTL HTML attachment. Downloaded images reference their original URLs to keep the file small. |
| POST `/admin/documents/:id/publish` | Publish and record the publication timestamp. |
| POST `/admin/documents/:id/archive` | Archive and immediately remove from public lookup. |
| POST `/admin/preview` | Render and sanitize `contentJson` without persisting it. |
| POST `/admin/uploads` | Upload raw PNG, JPEG or WebP bytes using the corresponding Content-Type. |
| GET / OPTIONS `/public/documents?route=/wallet` | List published summaries for the exact route, ordered by `sortOrder` and key. Missing route returns 404. |
| GET / OPTIONS `/public/documents/by-key?route=/wallet&key=withdrawal-guide` | Fetch one published document with GitHub Flavored Markdown in `data.contentMarkdown`. Unpublished and absent documents return 404. |
| POST / OPTIONS `/public/documents/feedback` | Record an anonymous vote for a published document using `{ route, key, responseId, helpful }`. Reusing a response UUID replaces that vote. |

```sh
curl --get --data-urlencode "route=/wallet" http://localhost:3000/api/v1/public/documents
curl --get --data-urlencode "route=/wallet" --data-urlencode "key=withdrawal-guide" http://localhost:3000/api/v1/public/documents/by-key
```

Copy [the typed client](examples/dochub-client.ts) and [TanStack Query help panel](examples/help-panel.tsx) into the consuming application. Install `react-markdown` and `remark-gfm` there and mount the panel below that application's QueryClientProvider. The panel renders Markdown with embedded HTML disabled. Consumers previously reading `data.contentHtml` should switch to `data.contentMarkdown`. Markdown preserves semantic formatting such as headings, lists, and ordinary tables. HTML-only styling such as text colors and merged table cells is not part of this output.

Use the exported `ActionHelp` next to an action to fetch its guide on demand. For example, pass `route="/wallet"`, `documentKey="withdrawal-guide"`, and `label="راهنمای برداشت"`. The help panel includes anonymous feedback. Editors see the tally in the document editor and can set a review owner and due date there. These review fields are private to the admin API.

## Design and operational behavior

- The App Router renders the overview on the server. Interactive lists and editor workflows use TanStack Query, with filters represented in the query key and invalidation on writes. The Mantine Tiptap editor loads separately. HeroUI handles application dialogs and buttons. Admin styles use the local IRANYekan files and design tokens sourced from `jamx-web/src/styles/tokens`.
- Route handlers validate and translate HTTP requests. Server-side document operations use Drizzle and enforce publication, per-route key uniqueness, and revision checks independently of React. Foreign keys prevent deleting a route that still contains documents.
- Tiptap JSON is authoritative. The server validates node structure and derives sanitized HTML and searchable plain text. JSON and HTML are stored in gzip files referenced by SQLite. Lists omit rich-text bodies and image binaries live outside SQLite.
- Existing documents autosave after a pause. Writes are serialized by the editor and each update checks the stored revision. Publishing exposes subsequent saves to the currently published document. Archive first if you need to revise a published document privately.
- Public requests bypass caches so publication and edits take effect immediately. SQLite indexes support route/key, status, ordering and recent changes. An FTS5 trigram index covers substring search for terms of three or more characters. Shorter terms scan the filtered candidates.
- Routes use exact, case-sensitive matching following normalization. Parameterized routes such as `/users/:id` could be added as a distinct matching policy with explicit precedence.
