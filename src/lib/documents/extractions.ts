import { EXTRACTIONS_STORE, transact as dbTransact } from "./db";
import type { DocumentType } from "./project-documents";

function transact<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return dbTransact(EXTRACTIONS_STORE, mode, run);
}

/**
 * Repository for Phase 2 extraction results. Stored separately from the
 * original files (project-documents store); the original is never
 * overwritten. One record per (project, document type), always bound
 * to the document version it was extracted from: reprocessing replaces
 * the record (no duplicates), and a stale version is detectable.
 */
export type ExtractionStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface ExtractionUnit {
  kind: "page" | "heading" | "paragraph" | "table";
  /** "Page 1" for PDFs; heading text level info for DOCX. */
  label: string;
  text: string;
  page?: number;
  level?: number;
}

export interface DocumentExtraction {
  id: string;
  projectId: string;
  documentId: string;
  documentType: DocumentType;
  documentVersion: number;
  originalFilename: string;
  mimeType: string;
  status: ExtractionStatus;
  units: ExtractionUnit[];
  warnings: string[];
  error: string | null;
  totalPages: number | null;
  pagesWithText: number | null;
  durationMs: number | null;
  extractedAt: string | null;
  updatedAt: string;
}

export function extractionKey(projectId: string, documentType: DocumentType): string {
  return `${projectId}:${documentType}`;
}

export async function getExtraction(
  projectId: string,
  documentType: DocumentType,
): Promise<DocumentExtraction | null> {
  const record = await transact<DocumentExtraction | undefined>("readonly", (store) =>
    store.get(extractionKey(projectId, documentType)),
  );
  return record ?? null;
}

export async function listExtractions(projectId: string): Promise<DocumentExtraction[]> {
  const records = await transact<DocumentExtraction[]>("readonly", (store) =>
    store.index("by-project").getAll(projectId),
  );
  return records;
}

export async function saveExtraction(extraction: DocumentExtraction): Promise<DocumentExtraction> {
  await transact("readwrite", (store) => store.put(extraction));
  return extraction;
}

export async function deleteExtraction(
  projectId: string,
  documentType: DocumentType,
): Promise<void> {
  await transact("readwrite", (store) => store.delete(extractionKey(projectId, documentType)));
}
