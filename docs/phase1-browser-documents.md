# Phase 1 — Browser document upload (verification guide)

URS/FS upload on the project detail page, per `spec.md` Phase 1.
Originals and metadata live in IndexedDB (`release-ready-documents`
database, `project-documents` store) behind
`src/lib/documents/project-documents.ts`. The LocalStorage application
data and the deferred Neon/Vercel Blob foundation are untouched.

## Manual verification

1. `npm run dev`, open a project (e.g. `/projects/payments`).
2. In **Project documents**, upload a PDF as URS and a DOCX as FS.
   Each shows filename, size, upload date, version, and `Uploaded`.
3. Refresh the page and navigate away and back: both documents remain.
4. Replace the URS with a different PDF: the URS version increments
   and the FS entry is unchanged. Repeat in the other direction.
5. Remove the FS: only the FS entry disappears.
6. Try a `.txt` file and an 11 MB PDF: both are rejected with an
   explanatory message and the stored document does not change.
7. In DevTools → Application → IndexedDB, confirm one record per
   document under `payments:URS` / `payments:FS` containing the file
   blob and metadata.

Automated evidence: the same flows were exercised in headless Chrome
(upload, refresh, re-entry, independent replace, invalid type,
oversized, forced storage failure, delete) with all checks passing.

## Limits

- PDF/DOCX only, 10 MB max (`MAX_FILE_SIZE_BYTES` in the repository
  module). Validation checks extension, browser-reported MIME, size.
- IndexedDB is per-browser and can be cleared by the user or browser;
  the UI says so. No cross-device or server durability (spec.md 7.4).
- Quota failures surface as an error and never as success; the file
  input stays usable for retry after any failure.
