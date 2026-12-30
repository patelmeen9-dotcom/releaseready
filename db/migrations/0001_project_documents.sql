-- Phase 1: metadata for one active URS and one active FS per project
-- (spec.md section 6, FR-003/FR-007). Original files live in private
-- Vercel Blob; only their pathname (storage_key) is kept here.
-- project_id is TEXT with no foreign key for now: projects still live
-- in the LocalStorage prototype store and have no Postgres table yet.
-- Add the FK when projects move server-side; do not invent one here.

CREATE TABLE IF NOT EXISTS project_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('URS', 'FS')),
  original_filename TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  storage_provider TEXT NOT NULL DEFAULT 'vercel-blob',
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
  document_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'UPLOADED'
    CHECK (status IN ('UPLOADED', 'PROCESSING', 'FAILED')),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, document_type)
);

CREATE INDEX IF NOT EXISTS project_documents_project_id_idx
  ON project_documents (project_id);
