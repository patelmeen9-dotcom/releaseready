-- Database foundation, step 2 of 3: persistent extraction records.
-- Mirrors the browser document-extractions model (statuses, warnings,
-- page counts) but binds each record to one document version and stores
-- units as individual queryable rows instead of an embedded array.

CREATE TABLE IF NOT EXISTS document_extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES project_documents (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('URS', 'FS')),
  document_version INTEGER NOT NULL CHECK (document_version >= 1),
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
  warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  error TEXT,
  total_pages INTEGER CHECK (total_pages IS NULL OR total_pages >= 0),
  pages_with_text INTEGER CHECK (pages_with_text IS NULL OR pages_with_text >= 0),
  duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
  extracted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_id, document_version)
);

CREATE INDEX IF NOT EXISTS document_extractions_project_idx
  ON document_extractions (project_id);

CREATE INDEX IF NOT EXISTS document_extractions_document_idx
  ON document_extractions (document_id, document_version);

CREATE TABLE IF NOT EXISTS extraction_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  extraction_id UUID NOT NULL REFERENCES document_extractions (id) ON DELETE CASCADE,
  unit_index INTEGER NOT NULL CHECK (unit_index >= 0),
  kind TEXT NOT NULL CHECK (kind IN ('page', 'heading', 'paragraph', 'table')),
  label TEXT NOT NULL DEFAULT '',
  page INTEGER CHECK (page IS NULL OR page >= 1),
  level INTEGER CHECK (level IS NULL OR level BETWEEN 1 AND 6),
  text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (extraction_id, unit_index)
);

CREATE INDEX IF NOT EXISTS extraction_units_extraction_idx
  ON extraction_units (extraction_id, unit_index);
