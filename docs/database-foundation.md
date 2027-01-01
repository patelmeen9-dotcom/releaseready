# Database foundation and document intelligence preparation

Persistent Neon PostgreSQL foundation for ReleaseReady, plus the
schema that a future hosted-LLM structure extraction step will fill.
No LLM integration, embeddings, or AI framework is introduced here.

## Existing architecture assessment (before this change)

| Layer | Where it lives today | Notes |
| --- | --- | --- |
| App data (projects incl. seed slug ids such as `payments`, change requests, impacts, UAT, releases, settings) | LocalStorage key `release-ready:store` via the [data store](../src/lib/data/storage.ts) and the [data repositories](../src/lib/data/repositories/projects.ts) | Working prototype layer, untouched by this change |
| Original URS/FS files and document metadata | IndexedDB `release-ready-documents` v2, `project-documents` store via the [browser documents repository](../src/lib/documents/project-documents.ts) | File `Blob` and metadata in one record, one active document per (project, type), `documentVersion` increments on replace |
| Text extraction results | IndexedDB `document-extractions` store via the [browser extractions repository](../src/lib/documents/extractions.ts) | One record per (project, type) bound to a document version; units are an embedded array inside the record |
| Extraction execution | Browser-only in the [extraction service](../src/lib/documents/extraction-service.ts) (PDF.js from `public/pdfjs`, Mammoth) | Working PDF/DOCX extraction, untouched by this change |
| Server database | Neon PostgreSQL through `@neondatabase/serverless` in the [server db client](../src/lib/server/db.ts), config in the [server env](../src/lib/server/env.ts) | Fail-fast env handling, server-only |
| Server document metadata | `project_documents` table ([migration 0001](../db/migrations/0001_project_documents.sql)) and the [server documents repository](../src/lib/server/project-documents.ts) | Foundation only; the only caller so far is the [persistence health route](../src/app/api/health/persistence/route.ts) |
| Original file storage (server) | Private Vercel Blob via the [blob storage module](../src/lib/server/blob-storage.ts) | `access: "private"`, generated pathnames only, returned URLs deliberately discarded |
| Migrations | [migrate script](../scripts/migrate.mjs) applies `db/migrations/*.sql` in filename order | Plain-statement runner: it strips `--` comment lines and splits on `;`, so migrations must stay free of dollar-quoted bodies and triggers |

Confirmed state of this workspace: no `DATABASE_URL` or
`BLOB_READ_WRITE_TOKEN` is configured and no local PostgreSQL is
installed, so live Neon connectivity is unverified here, exactly as
the [persistence guide](persistence.md) already records. Schema
validation in this change was therefore run against a real PostgreSQL
engine in a scratch environment (see Validation), and the same
commands must be re-run against Neon once credentials exist.

## Schema design

New migrations, applied after 0001 by the existing runner:

1. [0002_projects_and_document_versions.sql](../db/migrations/0002_projects_and_document_versions.sql) — `projects`, the deferred `project_documents.project_id` foreign key, and `project_document_versions`.
2. [0003_document_extractions.sql](../db/migrations/0003_document_extractions.sql) — `document_extractions` and `extraction_units`.
3. [0004_structure_extraction.sql](../db/migrations/0004_structure_extraction.sql) — `structure_extraction_runs`, `structure_nodes`, `structure_review_events`.

### ER diagram

```text
projects (id TEXT PK, slug ids adopted unchanged)
  |
  |--< project_documents (id UUID PK, UNIQUE(project_id, document_type))   [0001, FK added in 0002]
  |      |
  |      |--< project_document_versions (UNIQUE(document_id, document_version), storage_key UNIQUE)
  |      |
  |      |--< document_extractions (UNIQUE(document_id, document_version))
  |      |      |
  |      |      |--< extraction_units (UNIQUE(extraction_id, unit_index))
  |      |      |
  |      |      |--< structure_extraction_runs
  |      |             |
  |      |             |--< structure_nodes (parent_id self-FK, source_extraction_unit_id -> extraction_units)
  |      |                    |
  |      |                    |--< structure_review_events
  |      |
  |      +-- (runs and events also carry document_id / run_id denormalised FKs for direct querying)
```

Every foreign key cascades on delete except
`structure_nodes.source_extraction_unit_id`, which is `ON DELETE SET NULL`
so re-extracting text never destroys an existing reviewed hierarchy;
the node keeps its copied `source_text`, `source_page`, and
`requirement_identifier`.

### Decisions and alternatives

| Decision | Chosen | Alternative rejected | Why |
| --- | --- | --- | --- |
| Project primary key | `projects.id TEXT`, adopting existing slug ids such as `payments` | New UUID keys with a mapping table | Existing LocalStorage projects, URLs (`/projects/payments`), and `project_documents.project_id TEXT` already use slugs; inventing a second identity would force a data migration before any value exists |
| Document versioning | `project_documents` stays the one active document per (project, type); `project_document_versions` appends one row per version | Replacing the 0001 table with a versions-only model | 0001 and its repository are the retained foundation; version history must be additive and non-destructive, and the active-document lookup stays one indexed query |
| Extraction storage | `document_extractions` row per (document, version) plus `extraction_units` rows with `unit_index` | Copying the browser model (units as one JSONB array) | Structure extraction and review need to reference, filter, and join individual pages and sections; JSONB is kept only for `warnings`, which are only ever read whole |
| Hierarchy storage | `structure_nodes` rows with `parent_id` self-FK, `node_type` check (`module`, `submodule`, `functionality`, `requirement`), `sort_order` | One JSONB tree per run | The task requires queryable modules, submodules, functionalities, and requirements with parent-child links, per-node review status, and per-node source traceability; a JSON tree makes every one of those a full-document rewrite |
| Run provenance | `structure_extraction_runs` carries nullable `model_provider`, `model_name`, `prompt_version`, and `parameters JSONB` | Hard-coding a provider now | No LLM is implemented yet; the run must still be versioned and reproducible when one is chosen |
| Human review | Append-only `structure_review_events` plus current `review_status` on the node | Only a status column on the node | Approval history (who, when, previous and new status, note) is an audit requirement; the column keeps current-state queries cheap while events keep the trail |
| Migration style | Idempotent plain DDL (`IF NOT EXISTS`, drop-and-re-add for the new FK), no triggers or functions | A new migration framework or ORM (Prisma, Drizzle) | The existing runner splits files on `;` and re-applies every file; the retained Neon driver and runner are sufficient and the task forbids an ORM without need |
| updated_at handling | Repository functions set `updated_at = now()` on update | Database triggers | Trigger bodies contain `;` inside dollar-quoted blocks, which the existing statement-splitting runner cannot apply |

## Repository functions

Server-only, following the existing pattern in
[src/lib/server/project-documents.ts](../src/lib/server/project-documents.ts)
(the Neon `sql` seam in [src/lib/server/db.ts](../src/lib/server/db.ts) is the only
database access point, so no other module builds SQL):

- [projects repository](../src/lib/server/projects.ts): `createProject`, `getProject`, `listProjects`, `updateProject`, `deleteProject` (cascades to everything below it).
- [documents repository](../src/lib/server/project-documents.ts): existing `upsertProjectDocument`, `getProjectDocument`, `listProjectDocuments`, `deleteProjectDocument` unchanged; added `recordDocumentVersion` and `listDocumentVersions`.
- [extractions repository](../src/lib/server/extractions.ts): `upsertDocumentExtraction`, `replaceExtractionUnits`, `saveDocumentExtraction`, `getDocumentExtraction`, `listExtractionUnits`.
- [structure repository](../src/lib/server/structure-extraction.ts): `createStructureRun`, `updateStructureRunStatus`, `getStructureRun`, `createStructureNode`, `listStructureNodes`, `recordReviewEvent` (also moves the node review status), `listReviewEvents`.

Nothing in the browser flow imports these yet. Wiring upload,
extraction, and structure APIs to them is the next task, not a silent
behaviour change here.

## File storage transition plan (IndexedDB to private Vercel Blob)

Current state: the working browser flow stores originals in IndexedDB
and extracts text in the browser; the server side already has private
Blob helpers (`putPrivateDocument`, `deletePrivateDocument`,
`generateStorageKey` in the
[blob storage module](../src/lib/server/blob-storage.ts)) and document metadata
tables, but no upload route uses them yet.

Transition, in order, without removing existing functionality:

1. Add a server upload route: validate extension, MIME, and size server-side (same rules as the browser validation), `putPrivateDocument` first, then `upsertProjectDocument`, then `recordDocumentVersion`, and only then retire the previous Blob object. If metadata persistence fails after the Blob write, delete the new object so no orphan or false success remains.
2. Point the project documents UI at that route while keeping the IndexedDB repositories as the offline fallback during rollout; both flows already produce the same metadata shape (`storageProvider` distinguishes `indexeddb` from `vercel-blob`).
3. Run browser extraction against a server-fetched copy of the original (authorised download route using the stored pathname, never a public URL), then persist results with `saveDocumentExtraction` instead of, or mirrored to, IndexedDB.
4. Backfill: for each IndexedDB document, upload the stored `Blob` once, record its version row, and mark the project migrated; keep IndexedDB data read-only until every project is confirmed migrated.
5. Only after backfill is verified, retire the IndexedDB write path in a separate, explicitly approved change. No step deletes existing browser data automatically.

## Validation

Commands (Neon, once credentials exist):

```bash
cp .env.example .env.local   # fill DATABASE_URL and BLOB_READ_WRITE_TOKEN
npm run db:migrate           # applies 0001 to 0004 in order
curl -i http://localhost:3000/api/health/persistence
```

In this workspace (no credentials), migrations 0001 to 0004 were
applied to a scratch PostgreSQL with the same statement-splitting
logic as the migrate script, and project creation, document metadata
and versioning, extraction and unit persistence, structure hierarchy
creation, review events, foreign-key rejection, and cascade behaviour
were exercised there. Re-run `npm run db:migrate` plus those checks
against Neon before relying on this schema in production; the scratch
run does not prove Neon-region or credential behaviour.
