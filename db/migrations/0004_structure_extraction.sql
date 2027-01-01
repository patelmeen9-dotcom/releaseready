-- Database foundation, step 3 of 3: document structure intelligence.
-- Preparation only. No LLM integration, embeddings, or AI framework is
-- introduced here. A run captures one structure-extraction attempt over
-- one text extraction (provider and model stay nullable until a hosted
-- LLM is chosen). The hierarchy lives in structure_nodes rows joined by
-- parent_id, never as one unqueryable JSON document. JSONB is used only
-- for run parameters, node metadata, and review event payloads.

CREATE TABLE IF NOT EXISTS structure_extraction_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  extraction_id UUID NOT NULL REFERENCES document_extractions (id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES project_documents (id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  document_version INTEGER NOT NULL CHECK (document_version >= 1),
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
  model_provider TEXT,
  model_name TEXT,
  prompt_version TEXT,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  error TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS structure_runs_extraction_idx
  ON structure_extraction_runs (extraction_id);

CREATE INDEX IF NOT EXISTS structure_runs_project_idx
  ON structure_extraction_runs (project_id);

CREATE TABLE IF NOT EXISTS structure_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES structure_extraction_runs (id) ON DELETE CASCADE,
  parent_id UUID REFERENCES structure_nodes (id) ON DELETE CASCADE,
  node_type TEXT NOT NULL
    CHECK (node_type IN ('module', 'submodule', 'functionality', 'requirement')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  requirement_identifier TEXT,
  source_text TEXT NOT NULL DEFAULT '',
  source_page INTEGER CHECK (source_page IS NULL OR source_page >= 1),
  source_extraction_unit_id UUID REFERENCES extraction_units (id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  confidence NUMERIC(4, 3) CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  review_status TEXT NOT NULL DEFAULT 'UNREVIEWED'
    CHECK (review_status IN ('UNREVIEWED', 'APPROVED', 'REJECTED', 'NEEDS_CHANGES')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS structure_nodes_run_idx
  ON structure_nodes (run_id, sort_order);

CREATE INDEX IF NOT EXISTS structure_nodes_parent_idx
  ON structure_nodes (parent_id);

CREATE INDEX IF NOT EXISTS structure_nodes_requirement_idx
  ON structure_nodes (requirement_identifier);

CREATE TABLE IF NOT EXISTS structure_review_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id UUID NOT NULL REFERENCES structure_nodes (id) ON DELETE CASCADE,
  run_id UUID NOT NULL REFERENCES structure_extraction_runs (id) ON DELETE CASCADE,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('CREATED', 'APPROVED', 'REJECTED', 'NEEDS_CHANGES', 'COMMENT', 'EDITED')),
  reviewer TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  previous_status TEXT,
  new_status TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS structure_review_events_node_idx
  ON structure_review_events (node_id, created_at);

CREATE INDEX IF NOT EXISTS structure_review_events_run_idx
  ON structure_review_events (run_id, created_at);
