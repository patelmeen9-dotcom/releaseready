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

export async function deleteProjectDocument(id: string): Promise<boolean> {
  const rows = (await sql()`
    DELETE FROM project_documents WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}
