import { sql } from "./db";
import type { DocumentType } from "./project-documents";

/**
 * Data-access layer for document_extractions and extraction_units
 * (Neon Postgres). One extraction per (document, document version);
 * re-extraction replaces the record and its units. Units are rows so
 * pages and sections stay individually queryable for structure work.
 */
export type ExtractionStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type ExtractionUnitKind = "page" | "heading" | "paragraph" | "table";

export interface DocumentExtraction {
  id: string;
  documentId: string;
  projectId: string;
  documentType: DocumentType;
  documentVersion: number;
  originalFilename: string;
  mimeType: string;
  status: ExtractionStatus;
  warnings: string[];
  error: string | null;
  totalPages: number | null;
  pagesWithText: number | null;
  durationMs: number | null;
  extractedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExtractionUnit {
  id: string;
  extractionId: string;
  unitIndex: number;
  kind: ExtractionUnitKind;
  label: string;
  page: number | null;
  level: number | null;
  text: string;
}

export interface SaveExtractionInput {
  documentId: string;
  projectId: string;
  documentType: DocumentType;
  documentVersion: number;
  originalFilename: string;
  mimeType: string;
  status: ExtractionStatus;
  warnings: string[];
  error: string | null;
  totalPages: number | null;
  pagesWithText: number | null;
  durationMs: number | null;
  extractedAt: string | null;
}

export interface SaveExtractionUnitInput {
  kind: ExtractionUnitKind;
  label: string;
  page?: number | null;
  level?: number | null;
  text: string;
}

interface Row {
  id: string;
  document_id: string;
  project_id: string;
  document_type: DocumentType;
  document_version: number;
  original_filename: string;
  mime_type: string;
  status: ExtractionStatus;
  warnings: unknown;
  error: string | null;
  total_pages: number | null;
  pages_with_text: number | null;
  duration_ms: number | null;
  extracted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface UnitRow {
  id: string;
  extraction_id: string;
  unit_index: number;
  kind: ExtractionUnitKind;
  label: string;
  page: number | null;
  level: number | null;
  text: string;
}

function toExtraction(row: Row): DocumentExtraction {
  return {
    id: row.id,
    documentId: row.document_id,
    projectId: row.project_id,
    documentType: row.document_type,
    documentVersion: row.document_version,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    status: row.status,
    warnings: Array.isArray(row.warnings) ? row.warnings.map(String) : [],
    error: row.error,
    totalPages: row.total_pages,
    pagesWithText: row.pages_with_text,
    durationMs: row.duration_ms,
    extractedAt: row.extracted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toUnit(row: UnitRow): ExtractionUnit {
  return {
    id: row.id,
    extractionId: row.extraction_id,
    unitIndex: row.unit_index,
    kind: row.kind,
    label: row.label,
    page: row.page,
    level: row.level,
    text: row.text,
  };
}

/** Insert or replace the extraction for one document version. */
export async function upsertDocumentExtraction(
  input: SaveExtractionInput,
): Promise<DocumentExtraction> {
  const rows = (await sql()`
    INSERT INTO document_extractions
      (document_id, project_id, document_type, document_version,
       original_filename, mime_type, status, warnings, error,
       total_pages, pages_with_text, duration_ms, extracted_at)
    VALUES
      (${input.documentId}, ${input.projectId}, ${input.documentType},
       ${input.documentVersion}, ${input.originalFilename}, ${input.mimeType},
       ${input.status}, ${JSON.stringify(input.warnings)}::jsonb, ${input.error},
       ${input.totalPages}, ${input.pagesWithText}, ${input.durationMs}, ${input.extractedAt})
    ON CONFLICT (document_id, document_version) DO UPDATE SET
      project_id = EXCLUDED.project_id,
      document_type = EXCLUDED.document_type,
      original_filename = EXCLUDED.original_filename,
      mime_type = EXCLUDED.mime_type,
      status = EXCLUDED.status,
      warnings = EXCLUDED.warnings,
      error = EXCLUDED.error,
      total_pages = EXCLUDED.total_pages,
      pages_with_text = EXCLUDED.pages_with_text,
      duration_ms = EXCLUDED.duration_ms,
      extracted_at = EXCLUDED.extracted_at,
      updated_at = now()
    RETURNING *
  `) as Row[];
  return toExtraction(rows[0]);
}

/**
 * Replace all units of an extraction. The Neon HTTP driver has no
 * interactive transaction here, so units are deleted then re-inserted
 * in order; a failure mid-way leaves the extraction row visible with
 * its status for the caller to retry, never a false success.
 */
export async function replaceExtractionUnits(
  extractionId: string,
  units: SaveExtractionUnitInput[],
): Promise<ExtractionUnit[]> {
  await sql()`DELETE FROM extraction_units WHERE extraction_id = ${extractionId}`;
  const saved: ExtractionUnit[] = [];
  for (const [index, unit] of units.entries()) {
    const rows = (await sql()`
      INSERT INTO extraction_units (extraction_id, unit_index, kind, label, page, level, text)
      VALUES (${extractionId}, ${index}, ${unit.kind}, ${unit.label},
        ${unit.page ?? null}, ${unit.level ?? null}, ${unit.text})
      RETURNING *
    `) as UnitRow[];
    saved.push(toUnit(rows[0]));
  }
  return saved;
}

export async function saveDocumentExtraction(
  input: SaveExtractionInput,
  units: SaveExtractionUnitInput[],
): Promise<{ extraction: DocumentExtraction; units: ExtractionUnit[] }> {
  const extraction = await upsertDocumentExtraction(input);
  const savedUnits = await replaceExtractionUnits(extraction.id, units);
  return { extraction, units: savedUnits };
}

export async function getDocumentExtraction(
  documentId: string,
  documentVersion: number,
): Promise<DocumentExtraction | null> {
  const rows = (await sql()`
    SELECT * FROM document_extractions
    WHERE document_id = ${documentId} AND document_version = ${documentVersion}
  `) as Row[];
  return rows.length ? toExtraction(rows[0]) : null;
}

export async function listExtractionUnits(extractionId: string): Promise<ExtractionUnit[]> {
  const rows = (await sql()`
    SELECT * FROM extraction_units WHERE extraction_id = ${extractionId} ORDER BY unit_index
  `) as UnitRow[];
  return rows.map(toUnit);
}
