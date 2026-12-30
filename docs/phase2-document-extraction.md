# Phase 2 — Document text extraction (manual testing guide)

Extracted text for uploaded URS/FS documents, per `spec.md` Phase 2.
Extraction runs entirely in the browser: PDFs via `pdfjs-dist`
(page by page), DOCX via `mammoth` (headings, paragraphs, tables).
Results persist in IndexedDB (`document-extractions` store) separately
from the originals, bound to the document version they came from.
No OCR, chunking, embeddings, or server storage is involved.

## Manual tests

Setup: `npm run dev`, open a project with the Project documents
section (e.g. `/projects/payments`).

1. **PDF extraction.** Upload a text-based PDF as URS, click
   **Extract text**. Status moves to Completed and the preview opens.
2. **Verify pages.** In the preview, confirm every page appears with
   its page number, text order matches the PDF, and wording —
   including requirement IDs such as `FR-001` — is unchanged. A page
   with no selectable text must show the scanned/OCR note, not vanish.
3. **TXT export.** Click **Download TXT**. Open the `.txt`: header
   shows original filename, type URS, version, status, total pages;
   each page sits between `PAGE n` separators; the file ends with
   `END OF EXTRACTED CONTENT`. Compare against the original PDF.
4. **DOCX extraction.** Upload a DOCX as FS with headings, paragraphs,
   and a table. Extract and confirm headings appear in order, table
   rows render as `cell | cell` lines, and order matches the document.
5. **DOCX TXT export.** Download and compare with the original DOCX.
6. **Persistence.** Refresh the page and reopen the project. The
   Completed status, preview, and TXT download must be available
   without re-extracting. (Optional: confirm the record in DevTools →
   Application → IndexedDB → `release-ready-documents` →
   `document-extractions`.)
7. **Replacement.** Replace the URS with a different PDF. The old
   extraction must disappear (a notice explains the version changed);
   extract again and confirm the new content and version number.
8. **Retry after failure.** Upload a corrupted or empty file with a
   `.pdf`/`.docx` extension (Phase 1 only checks extension/MIME/size),
   extract, and confirm a Failed status with a readable error. The
   original remains uploaded; **Retry extraction** is available.
9. **Invalid documents.** Repeat with a password-protected PDF: the
   error must say it is password-protected. A fully scanned PDF must
   fail with the OCR-not-supported message rather than "succeeding"
   with empty content.
10. **Removal.** Remove a document: its extraction disappears with it.

## Notes and limits

- Status lifecycle: Not extracted → Processing → Completed / Failed.
  A record left in Processing (tab closed mid-extraction) can simply
  be extracted again; re-extraction replaces the record, never
  duplicates it.
- PDF text order follows the PDF's internal text order; multi-column
  layouts and tables may read differently from visual order. PDF
  tables have no explicit structure at this phase.
- DOCX structure depends on Word heading styles; text in text boxes,
  headers/footers, and tracked-change deletions may not appear.
- Development builds log extraction diagnostics (filename, type,
  page/unit counts, duration, warnings) to the console — never the
  document contents.
