# Phase 1 persistence foundation (Task 1)

This is the infrastructure Task 2 (upload API) builds on. No upload,
extraction, OCR, chunking, embedding, or approval code lives here.

## Stack (spec.md section 5)

| Concern | Provider | Access seam |
| --- | --- | --- |
| Document metadata | Neon Postgres | `src/lib/server/project-documents.ts` (only SQL) |
| Original files | Vercel Blob, **private** store | `src/lib/server/blob-storage.ts` (pathnames only) |
| Connection | `@neondatabase/serverless` HTTP driver | `src/lib/server/db.ts` |
| Configuration | Environment variables | `src/lib/server/env.ts` |

The existing frontend and LocalStorage data layer are untouched.

## Setup

1. Create a Neon project and copy its connection string.
2. In Vercel, create a Blob store with **private** access and copy its
   read-write token. (A public store would defeat the design; originals
   must never be reachable by URL.)
3. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` and
   `BLOB_READ_WRITE_TOKEN`. In production, set the same variables in the
   Vercel project settings. Never commit `.env.local` (gitignored).
4. Apply the schema: `npm run db:migrate`
   (runs `db/migrations/*.sql` in filename order).
5. Verify (see below).

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Neon connection string, server-side only |
| `BLOB_READ_WRITE_TOKEN` | yes | Private Blob store token, server-side only |
| `UPLOAD_MAX_FILE_SIZE_BYTES` | no | Default `10485760` (10 MiB); enforced by Task 2 |

Missing variables fail fast with an error naming the variable — values
are never printed, logged, or sent to the browser.

## Schema

`project_documents` (see `db/migrations/0001_project_documents.sql`):
one row per (project, document type) via `UNIQUE (project_id,
document_type)`, so a project holds one active URS and one active FS
and each replaces independently (FR-003/FR-004). `storage_key` is the
generated Blob pathname (`projects/<projectId>/<URS|FS>/<uuid>.<ext>`);
user filenames are kept only as display metadata in
`original_filename`. `project_id` has no foreign key yet because
projects still live in the LocalStorage prototype store; add the FK
when projects move server-side.

## Verifying connectivity

```bash
npm run dev
curl -i http://localhost:3000/api/health/persistence
```

- `200 {"ok":true,"database":"ok","blob":"ok"}` — both providers respond.
- `503` with `"not_configured"` plus a `missing` list — set the named
  variables; nothing is wrong with the code.
- `503` with `"error"` — the variable is set but the provider rejected
  the call (wrong value, wrong region/store, or provider outage).

The response contains status names only: no connection strings, tokens,
or Blob URLs.

## Security invariants

- Blobs are written with `access: "private"`; the SDK's returned URL is
  deliberately discarded. Only pathnames persist, and downloads must go
  through a future authorised server route.
- Storage keys are generated (`generateStorageKey`); user-supplied
  filenames are never used as paths.
- All modules under `src/lib/server/` are server-only. Do not import
  them from client components.

## Task 2 handoff

The upload route should: validate extension/MIME/size server-side,
`putPrivateDocument` first, then `upsertProjectDocument`, and only then
retire the previous object (delete the old `storageKey` from a prior
`getProjectDocument` call). If metadata persistence fails after the
Blob write, delete the new object so no orphan or false success remains
(FR-012).

## Current status

Implemented without live credentials in this workspace: no
`DATABASE_URL` / `BLOB_READ_WRITE_TOKEN` are configured here, so
connectivity is **unverified**, not failing. Once the variables exist,
run `npm run db:migrate` and the health check above.
