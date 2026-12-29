# ReleaseReady

ReleaseReady is a Change Request and UAT Management Platform for coordinating
software projects, change requests, impact assessments, user acceptance testing,
and release readiness.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Production verification uses
`npm run build`; `npm run lint` runs ESLint.

## Workspace routes

- `/` - Portfolio overview with request distribution, activity, and upcoming releases
- `/projects` and `/projects/[projectId]` - Searchable portfolio and project details
- `/change-requests` and `/change-requests/[requestId]` - Filterable request queue and change detail
- `/impact-analysis` - Risk, affected modules, components, and dependencies
- `/uat` and `/uat/[testId]` - Test case queue and interactive acceptance checklist
- `/release-readiness` - Release portfolio, readiness, UAT completion, and blockers
- `/settings` - Profile, notification and display preferences, demo-data reset

## Architecture

```text
src/
  app/            Next.js App Router routes (pages only consume useData())
  components/     App shell, badges, cards, states, UAT detail
  components/ui/  Button, Input, Select, Table, Radix Dialog, Radix Dropdown
  lib/
    data/
      types.ts          Domain entities with ISO timestamps
      seed-data.ts      Demo dataset, schema v1 (imported only by storage)
      storage.ts        localStorage load/save/reset, validation, migration
      calculations.ts   Readiness, blockers, dashboard stats, notifications
      store.tsx         DataProvider + useData() — the single data seam
      repositories/     Pure CRUD transforms + ports.ts (DB-agnostic ports)
    rag/
      types.ts          RAG domain types and extension points (types only)
    format.ts           Date/initials formatting
```

Data flow: pages → `useData()` (store) → repository transforms → localStorage.
Pages never import seed data. All modules share one store, so dashboard
metrics, sidebar health, notifications, and release readiness always agree.

## Persistence (current phase)

Browser `localStorage`, key `release-ready:store`, schema v1. On first launch
the demo dataset is seeded once; afterwards all projects, change requests,
impact assessments, UAT cases, releases, and preferences persist and survive
refresh. Invalid stored JSON triggers a safe reseed with a visible warning.
Reset only via Settings → Preferences → Reset demo data (with confirmation).
Failed and Blocked UAT cases are tracked as distinct states everywhere.

Release readiness is calculated, never hardcoded: 40% approved associated CRs +
40% passed UAT cases for those CRs + 20% blocker health, where blockers are
Failed UAT cases, Blocked UAT cases, and CRs in "Changes requested" (reported
as separate counts). A release with no associated CRs scores 0%.

## Future production architecture

- **Database: MySQL** (Hostinger production; PostgreSQL is not available there).
  No schema, API routes, or DB connection exists yet, by design. The repository
  ports in `src/lib/data/repositories/ports.ts` are the contract a MySQL
  implementation will satisfy behind API routes/Server Actions; the local
  implementations are bound in `repositories/index.ts`.
- **Audit/activity history** will be appended transactionally with each MySQL
  mutation via the `AuditRepository` port. No fake audit system exists locally.
- **RAG (next phase, not implemented):** domain extension points live in
  `src/lib/rag/types.ts` — documents, versions, metadata, chunks, embedding
  metadata, project/CR document links, retrieval citations, and AI impact
  assessment drafts (human-reviewed; manual assessments remain the fallback).
  Interfaces: `DocumentsRepository` and `RetrievalPort` in `ports.ts`.
  Large documents and embeddings will never go in localStorage; the local RAG
  prototype will evaluate IndexedDB, production will use MySQL metadata plus a
  vector store. No upload, extraction, chunking, embedding, retrieval, or LLM
  calls exist yet.

## Verification

`npm run lint` (ESLint), TypeScript check, and `npm run build` must pass.
CRUD, persistence-across-refresh, and cross-module consistency should be
verified in the browser before a client demo.
