-- Database foundation, step 1 of 3: projects and document version history.
-- Projects still live in the LocalStorage prototype store (slug TEXT ids
-- such as payments), so projects.id is TEXT to adopt those ids unchanged.
-- This migration also adds the project_documents -> projects foreign key
-- that 0001 deliberately deferred until projects moved server-side.
-- Note: on a database that already holds project_documents rows, insert
-- the matching projects rows before applying this file, or the foreign
-- key creation will fail by design (no orphan metadata is allowed).

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  team TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Planning'
    CHECK (status IN ('Active', 'Planning', 'On hold')),
  color TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE project_documents
  DROP CONSTRAINT IF EXISTS project_documents_project_id_fkey;

ALTER TABLE project_documents
  ADD CONSTRAINT project_documents_project_id_fkey
  FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE;

-- One row per uploaded version of a document. project_documents remains
-- the single active document per (project, type), while this table keeps
-- every version traceable to its own private Blob object.
CREATE TABLE IF NOT EXISTS project_document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES project_documents (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('URS', 'FS')),
  document_version INTEGER NOT NULL CHECK (document_version >= 1),
  original_filename TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  storage_provider TEXT NOT NULL DEFAULT 'vercel-blob',
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes >= 0),
  status TEXT NOT NULL DEFAULT 'UPLOADED'
    CHECK (status IN ('UPLOADED', 'PROCESSING', 'FAILED')),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_id, document_version)
);

CREATE INDEX IF NOT EXISTS project_document_versions_document_idx
  ON project_document_versions (document_id, document_version);

CREATE INDEX IF NOT EXISTS project_document_versions_project_idx
  ON project_document_versions (project_id);
