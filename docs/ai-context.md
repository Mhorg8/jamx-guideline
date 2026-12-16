# jamx-judline — AI development handoff

## What this project does

Persian RTL documentation admin for the JamX dashboard. Editors link help articles to dashboard routes and publish them. The separate `jamx-admin-panel` consumes published help by route and document key. Repository: `Mhorg8/jamx-guideline`. Intended production URL: `https://guidline.jaamxdev.ir`. Code identifiers prefixed with `DOCHUB_` refer to this application.

## Implemented

- Next.js App Router, TypeScript, HeroUI, Mantine Tiptap and TanStack Query. The UI uses local IRANYekan fonts and tokens sourced from `jamx-web`. HeroUI dialogs handle destructive actions and previews.
- The admin can manage routes and documents, edit drafts with revision-checked autosave, publish or archive them, upload images, and download the last saved revision as HTML.
- Current storage is SQLite with Drizzle migrations. Rich content remains Tiptap JSON with derived sanitized HTML in gzip files referenced by SQLite. Plain text supports search. Uploaded images live in a separate directory. Keep SQLite and both directories together when backing up the current system.
- `GET /api/v1/public/documents?route=/wallet` returns published summaries. `GET /api/v1/public/documents/by-key?route=/wallet&key=withdrawal-guide` returns the published document with **`data.contentMarkdown`**. This replaced `contentHtml` for public consumers. The backend derives GFM from sanitized HTML, so formatting that GFM cannot represent is omitted or simplified.
- `POST /api/v1/admin/routes/register` accepts `{ path, displayName }` and a server-only bearer token matching `DOCHUB_ROUTE_REGISTRATION_TOKEN`. Repeated requests for a normalized path return the same row and preserve manually edited metadata. Use a canonical route pattern for shared help on dynamic pages.
- The admin UI and other admin endpoints do not implement application authentication yet. Restrict them at the network or reverse proxy. The public API CORS allowlist is configured separately.
- Action-specific help uses the existing route and document key. The dashboard example exports `ActionHelp` to open an individual article next to an action. Anonymous helpful/not-helpful feedback can be submitted only for published documents. Editors can see tallies, assign a review owner, and set a review date. The admin list marks overdue documents. The owner is a text field until organization identities are implemented.

## Agreed target architecture — pending implementation

- PostgreSQL as the source of truth for Markdown and document revisions. Keep drafts separate from the published revision so edits never leak before publication. Publish and roll back by changing the active revision in a transaction and recording the actor and event.
- Store images and attachments in Object Storage. Keep text delivery through the public API, with authorization and publication decisions made by the application.
- Introduce organization login, editor and publisher permissions, and an audit log. Plan data migration from the current SQLite and gzip storage, including verification for documents whose rich formatting cannot round-trip to Markdown.
- Automatic route registration and the help panel have integration examples. Their wiring in the separate dashboard is outstanding. Production deployment has a runbook and has not been verified here.

## Where to start

- [Project setup and API reference](../README.md)
- [Linux deployment runbook](devops-deployment.fa.md)
- [Typed dashboard API client](../examples/dochub-client.ts), [Markdown help panel](../examples/help-panel.tsx), and [server-side route registration helper](../examples/register-dashboard-route.ts)
- `app/api/v1/` contains route handlers. `src/lib/documents.ts` contains document operations and `src/lib/document-storage.ts` handles file persistence. `src/features/admin/` contains the admin UI.
- Read `AGENTS.md` before editing, including the requirement to consult installed Next.js docs. Run `npm run db:migrate` for a fresh database and use `npm run db:seed` only for local demo data. Check `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

Inspect `git status` and `git diff` before assuming working-tree changes exist on the remote or have been deployed.
