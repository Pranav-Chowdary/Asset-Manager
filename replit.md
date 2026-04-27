# AppForge

A config-driven app generator. Users submit a JSON config that describes their data model (resources, fields, screens) and AppForge instantly provides a dashboard, dynamic forms, tables, and CRUD APIs for every resource.

## Stack

- **Frontend** — `artifacts/appforge`: React + Vite, Tailwind v4, Clerk, TanStack Query, react-i18next, Wouter
- **API server** — `artifacts/api-server`: Express + TypeScript, Drizzle ORM, Postgres, Clerk middleware
- **Shared libraries**:
  - `lib/api-spec/openapi.yaml` — single source of truth for the API
  - `lib/api-zod` — generated Zod schemas + types
  - `lib/api-client-react` — generated React Query hooks (Orval)
  - `lib/db` — Drizzle schemas and a shared `db` client

## Data model

- `apps` — per-user config-driven apps (`id`, `ownerId`, `name`, `slug`, `description`, `config jsonb`)
- `records` — rows for any (`appId`, `resource`) pair, stored in a `data jsonb` blob
- `notifications` — per-user in-app notifications (kind, title, body, read)

## Required features

- **CSV import** — `CsvImportDialog` parses CSV in the browser, lets the user map columns to schema fields, then POSTs `/api/apps/:appId/resources/:resource/import` which coerces values per the field type and bulk-inserts.
- **In-app notifications** — `NotificationBell` polls `/api/notifications` every 15s. The server emits notifications on app create/update, record create, and CSV import.
- **Multi-language** — `react-i18next` with English, Spanish, and French. Language is detected from `localStorage` (`appforge.lang`) or the browser, and switched via the header dropdown. Clerk is also localized.

## Config-driven rendering

`AppDetailPage` reads the app's config and renders:
- A sidebar of resources
- A dynamic table whose columns come from the resource's `fields`
- `DynamicForm` for create/edit, with field types (text, number, boolean, date, datetime, select, json) → matching inputs
- A summary card built from `/apps/:id/summary`

The server is **forgiving**: unknown fields are preserved, missing fields default to `null`, and values are coerced to the declared type. Invalid JSON in the builder shows a clear error before submission.

## Routes (frontend)

- `/` — landing (signed-out) or redirect to `/dashboard` (signed-in)
- `/sign-in/*?`, `/sign-up/*?` — Clerk
- `/dashboard` — list of user's apps
- `/builder` — paste JSON, pick a template, create an app
- `/apps/:appId[/:resource]` — config-driven app view

## API (selected)

- `GET/POST /api/apps`, `GET/PUT/DELETE /api/apps/:appId`, `GET /api/apps/:appId/summary`
- `GET/POST /api/apps/:appId/resources/:resource/records`
- `GET/PUT/DELETE /api/apps/:appId/resources/:resource/records/:recordId`
- `POST /api/apps/:appId/resources/:resource/import`
- `GET /api/notifications`, `POST /api/notifications/read-all`
- `GET /api/me`

All routes are gated by Clerk session auth (`requireAuth`).

## Local development

Workflows are managed by Replit:
- `artifacts/api-server: API Server` — Express on `$PORT`
- `artifacts/appforge: web` — Vite dev server

Database schema is pushed via `pnpm --filter @workspace/db db:push`.

## Notes for future changes

- After editing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen` to regenerate Zod and React Query bindings.
- After editing `lib/db/src/schema/*`, run `pnpm --filter @workspace/db db:push` to sync the database.
- The generated Orval `Record` type collides with TS built-in `Record`; import the renamed `RecordModel` from `@workspace/api-zod` instead.
