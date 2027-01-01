import { sql } from "./db";

/**
 * Data-access layer for project_documents (Neon Postgres).
 * This is the only module that speaks SQL for document metadata;
 * product logic (Task 2 upload API) calls these functions and never
 * builds queries itself, so the provider can change behind this seam.
 */
export type DocumentType = "URS" | "FS";
export type DocumentStatus = "UPLOADED" | "PROCESSING" | "FAILED";

export interface ProjectDocument {
  id: string;
  projectId: string;
  documentType: DocumentType;
  originalFilename: string;
  /** Blob pathname. Never a public URL; private blobs have none to share. */
  storageKey: string;
  storageProvider: string;
  mimeType: string;
  fileSizeBytes: number;
  documentVersion: number;
  status: DocumentStatus;
  uploadedAt: string;
  updatedAt: string;
}

export interface CreateProjectDocumentInput {
  projectId: string;
  documentType: DocumentType;
  originalFilename: string;
  storageKey: string;
  mimeType: string;
  fileSizeBytes: number;
  status?: DocumentStatus;
}

interface Row {
  id: string;
  project_id: string;
  document_type: DocumentType;
  original_filename: string;
  storage_key: string;
  storage_provider: string;
  mime_type: string;
  file_size_bytes: string | number;
  document_version: number;
  status: DocumentStatus;
  uploaded_at: string;
  updated_at: string;
}

function toDocument(row: Row): ProjectDocument {
  return {
    id: row.id,
    projectId: row.project_id,
    documentType: row.document_type,
    originalFilename: row.original_filename,
    storageKey: row.storage_key,
    storageProvider: row.storage_provider,
    mimeType: row.mime_type,
    fileSizeBytes: Number(row.file_size_bytes),
    documentVersion: row.document_version,
    status: row.status,
    uploadedAt: row.uploaded_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Insert the active document for (project, type), or replace it in
 * place (FR-003/FR-004: one active URS and one active FS per project,
 * each replaced independently). Callers must upload the new Blob
 * object first and retire the old one only after this succeeds
 * (FR-012); use getProjectDocument beforehand to learn the old key.
 */
export async function upsertProjectDocument(
  input: CreateProjectDocumentInput,
): Promise<ProjectDocument> {
  const rows = (await sql()`
    INSERT INTO project_documents
      (project_id, document_type, original_filename, storage_key,
       mime_type, file_size_bytes, status)
    VALUES
      (${input.projectId}, ${input.documentType}, ${input.originalFilename},
       ${input.storageKey}, ${input.mimeType}, ${input.fileSizeBytes},
       ${input.status ?? "UPLOADED"})
    ON CONFLICT (project_id, document_type) DO UPDATE SET
      original_filename = EXCLUDED.original_filename,
      storage_key = EXCLUDED.storage_key,
      mime_type = EXCLUDED.mime_type,
      file_size_bytes = EXCLUDED.file_size_bytes,
      status = EXCLUDED.status,
      document_version = project_documents.document_version + 1,
      uploaded_at = now(),
      updated_at = now()
    RETURNING *
  `) as Row[];
  return toDocument(rows[0]);
}

export interface SyncProjectDocumentInput extends CreateProjectDocumentInput {
  /** Version assigned by the source of truth (IndexedDB uploader). */
  documentVersion: number;
  storageProvider?: string;
}

/**
 * Idempotently persist document metadata at a known document version.
 * Retrying the same version rewrites the same row and version value,
 * and a stale retry (lower version) never regresses the active
 * document. Use this for browser sync; upsertProjectDocument remains
 * the server-side upload path that assigns the next version itself.
 */
export async function syncProjectDocument(
  input: SyncProjectDocumentInput,
): Promise<ProjectDocument> {
  const provider = input.storageProvider ?? "indexeddb";
  const rows = (await sql()`
    INSERT INTO project_documents
      (project_id, document_type, original_filename, storage_key,
       storage_provider, mime_type, file_size_bytes, document_version, status)
    VALUES
      (${input.projectId}, ${input.documentType}, ${input.originalFilename},
       ${input.storageKey}, ${provider}, ${input.mimeType}, ${input.fileSizeBytes},
       ${input.documentVersion}, ${input.status ?? "UPLOADED"})
    ON CONFLICT (project_id, document_type) DO UPDATE SET
      original_filename = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.original_filename ELSE project_documents.original_filename END,
      storage_key = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.storage_key ELSE project_documents.storage_key END,
      storage_provider = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.storage_provider ELSE project_documents.storage_provider END,
      mime_type = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.mime_type ELSE project_documents.mime_type END,
      file_size_bytes = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.file_size_bytes ELSE project_documents.file_size_bytes END,
      status = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN EXCLUDED.status ELSE project_documents.status END,
      document_version = GREATEST(project_documents.document_version, EXCLUDED.document_version),
      uploaded_at = CASE WHEN EXCLUDED.document_version >= project_documents.document_version
        THEN now() ELSE project_documents.uploaded_at END,
      updated_at = now()
    RETURNING *
  `) as Row[];
  return toDocument(rows[0]);
}

export async function getProjectDocument(
  projectId: string,
  documentType: DocumentType,
): Promise<ProjectDocument | null> {
  const rows = (await sql()`
    SELECT * FROM project_documents
    WHERE project_id = ${projectId} AND document_type = ${documentType}
  `) as Row[];
  return rows.length ? toDocument(rows[0]) : null;
}

export async function listProjectDocuments(
  projectId: string,
): Promise<ProjectDocument[]> {
  const rows = (await sql()`
    SELECT * FROM project_documents
    WHERE project_id = ${projectId}
    ORDER BY document_type
  `) as Row[];
  return rows.map(toDocument);
}

export interface ProjectDocumentVersion {
  id: string;
  documentId: string;
  projectId: string;
  documentType: DocumentType;
  documentVersion: number;
  originalFilename: string;
  storageKey: string;
  storageProvider: string;
  mimeType: string;
  fileSizeBytes: number;
  status: DocumentStatus;
  uploadedAt: string;
}

interface VersionRow {
  id: string;
  document_id: string;
  project_id: string;
  document_type: DocumentType;
  document_version: number;
  original_filename: string;
  storage_key: string;
  storage_provider: string;
  mime_type: string;
  file_size_bytes: string | number;
  status: DocumentStatus;
  uploaded_at: string;
}

function toVersion(row: VersionRow): ProjectDocumentVersion {
  return {
    id: row.id,
    documentId: row.document_id,
    projectId: row.project_id,
    documentType: row.document_type,
    documentVersion: row.document_version,
    originalFilename: row.original_filename,
    storageKey: row.storage_key,
    storageProvider: row.storage_provider,
    mimeType: row.mime_type,
    fileSizeBytes: Number(row.file_size_bytes),
    status: row.status,
    uploadedAt: row.uploaded_at,
  };
}

/**
 * Append the version-history row for an upload. Call after
 * upsertProjectDocument succeeds, with the returned document, so every
 * document version stays traceable to its own Blob object even after
 * the active document is replaced.
 */
export async function recordDocumentVersion(
  document: ProjectDocument,
): Promise<ProjectDocumentVersion> {
  const rows = (await sql()`
    INSERT INTO project_document_versions
      (document_id, project_id, document_type, document_version,
       original_filename, storage_key, storage_provider, mime_type,
       file_size_bytes, status, uploaded_at)
    VALUES
      (${document.id}, ${document.projectId}, ${document.documentType},
       ${document.documentVersion}, ${document.originalFilename},
       ${document.storageKey}, ${document.storageProvider}, ${document.mimeType},
       ${document.fileSizeBytes}, ${document.status}, ${document.uploadedAt})
    ON CONFLICT (document_id, document_version) DO NOTHING
    RETURNING *
  `) as VersionRow[];
  if (rows.length) return toVersion(rows[0]);
  const existing = await listDocumentVersions(document.id);
  const found = existing.find((v) => v.documentVersion === document.documentVersion);
  if (!found) throw new Error("Document version could not be recorded.");
  return found;
}

export async function listDocumentVersions(documentId: string): Promise<ProjectDocumentVersion[]> {
  const rows = (await sql()`
    SELECT * FROM project_document_versions
    WHERE document_id = ${documentId}
    ORDER BY document_version
  `) as VersionRow[];
  return rows.map(toVersion);
}

export async function deleteProjectDocument(id: string): Promise<boolean> {
  const rows = (await sql()`
    DELETE FROM project_documents WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}
