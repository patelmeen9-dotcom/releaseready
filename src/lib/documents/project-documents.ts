/**
 * Phase 1 browser persistence (spec.md FR-006/FR-007): original URS/FS
 * files and their metadata live in IndexedDB, behind this repository.
 * Nothing else in the app touches IndexedDB directly, and the existing
 * LocalStorage data layer is untouched. Storage-provider independent
 * shapes (spec.md 6.2) keep a future server migration possible.
 */
import { DOCUMENTS_STORE as STORE, transact as dbTransact } from "./db";

export type DocumentType = "URS" | "FS";
export type DocumentStatus = "UPLOADED" | "PROCESSING" | "FAILED";

export interface ProjectDocumentMetadata {
  id: string;
  documentId: string;
  projectId: string;
  documentType: DocumentType;
  originalFilename: string;
  /** IndexedDB record reference (the store key). Never a filename. */
  storageKey: string;
  storageProvider: "indexeddb";
  mimeType: string;
  fileSizeBytes: number;
  documentVersion: number;
  status: DocumentStatus;
  uploadedAt: string;
  updatedAt: string;
}

interface StoredDocument extends ProjectDocumentMetadata {
  file: Blob;
}

/** Configured maximum upload size (FR-005). 10 MiB. */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export class DocumentValidationError extends Error {}
export { DocumentStorageError } from "./db";

/** FR-005: extension, MIME type, and size are all checked client-side. */
export function validateDocumentFile(file: File): void {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const expectedMime = MIME_BY_EXTENSION[ext];
  if (!expectedMime) {
    throw new DocumentValidationError(
      `"${file.name}" is not supported. Upload a PDF or DOCX file.`,
    );
  }
  if (file.type && file.type !== expectedMime) {
    throw new DocumentValidationError(
      `"${file.name}" does not look like a ${ext.toUpperCase()} file (browser reported "${file.type}").`,
    );
  }
  if (file.size === 0) {
    throw new DocumentValidationError(`"${file.name}" is empty.`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new DocumentValidationError(
      `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB, over the ${
        MAX_FILE_SIZE_BYTES / 1024 / 1024
      } MB limit.`,
    );
  }
}

function recordKey(projectId: string, documentType: DocumentType): string {
  return `${projectId}:${documentType}`;
}

function transact<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return dbTransact(STORE, mode, run);
}

function toMetadata(stored: StoredDocument): ProjectDocumentMetadata {
  const metadata: ProjectDocumentMetadata = {
    id: stored.id,
    documentId: stored.documentId,
    projectId: stored.projectId,
    documentType: stored.documentType,
    originalFilename: stored.originalFilename,
    storageKey: stored.storageKey,
    storageProvider: stored.storageProvider,
    mimeType: stored.mimeType,
    fileSizeBytes: stored.fileSizeBytes,
    documentVersion: stored.documentVersion,
    status: stored.status,
    uploadedAt: stored.uploadedAt,
    updatedAt: stored.updatedAt,
  };
  return metadata;
}

export async function listProjectDocuments(
  projectId: string,
): Promise<ProjectDocumentMetadata[]> {
  const records = await transact<StoredDocument[]>("readonly", (store) =>
    store.index("by-project").getAll(projectId),
  );
  return records.map(toMetadata).sort((a, b) => a.documentType.localeCompare(b.documentType));
}

export async function getProjectDocumentFile(
  projectId: string,
  documentType: DocumentType,
): Promise<Blob | null> {
  const record = await transact<StoredDocument | undefined>("readonly", (store) =>
    store.get(recordKey(projectId, documentType)),
  );
  return record?.file ?? null;
}

/**
 * Store the active document for (project, type), replacing any previous
 * one in the same transaction; the other type is never touched
 * (FR-003/FR-004/FR-015). Resolves only after the commit succeeds.
 */
export async function saveProjectDocument(
  projectId: string,
  documentType: DocumentType,
  file: File,
): Promise<ProjectDocumentMetadata> {
  validateDocumentFile(file);
  const key = recordKey(projectId, documentType);
  const existing = await transact<StoredDocument | undefined>("readonly", (store) =>
    store.get(key),
  );
  const now = new Date().toISOString();
  const record: StoredDocument = {
    id: key,
    documentId: existing?.documentId ?? crypto.randomUUID(),
    projectId,
    documentType,
    originalFilename: file.name,
    storageKey: key,
    storageProvider: "indexeddb",
    mimeType: file.type || MIME_BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream",
    fileSizeBytes: file.size,
    documentVersion: (existing?.documentVersion ?? 0) + 1,
    status: "UPLOADED",
    uploadedAt: now,
    updatedAt: now,
    file,
  };
  await transact("readwrite", (store) => store.put(record));
  return toMetadata(record);
}

export async function deleteProjectDocument(
  projectId: string,
  documentType: DocumentType,
): Promise<void> {
  await transact("readwrite", (store) => store.delete(recordKey(projectId, documentType)));
}
