import { sql } from "./db";

/**
 * Data-access layer for structure_extraction_runs, structure_nodes and
 * structure_review_events (Neon Postgres). Preparation for hosted-LLM
 * structure extraction: no model is called from here. The hierarchy is
 * stored as rows with parent_id links and exact source traceability
 * (source text, page, requirement identifier, extraction unit).
 */
export type StructureRunStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type StructureNodeType = "module" | "submodule" | "functionality" | "requirement";
export type ReviewStatus = "UNREVIEWED" | "APPROVED" | "REJECTED" | "NEEDS_CHANGES";
export type ReviewEventType = "CREATED" | "APPROVED" | "REJECTED" | "NEEDS_CHANGES" | "COMMENT" | "EDITED";

export interface StructureExtractionRun {
  id: string;
  extractionId: string;
  documentId: string;
  projectId: string;
  documentVersion: number;
  status: StructureRunStatus;
  modelProvider: string | null;
  modelName: string | null;
  promptVersion: string | null;
  parameters: Record<string, unknown>;
  error: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StructureNode {
  id: string;
  runId: string;
  parentId: string | null;
  nodeType: StructureNodeType;
  title: string;
  description: string;
  requirementIdentifier: string | null;
  sourceText: string;
  sourcePage: number | null;
  sourceExtractionUnitId: string | null;
  sortOrder: number;
  confidence: number | null;
  reviewStatus: ReviewStatus;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface StructureReviewEvent {
  id: string;
  nodeId: string;
  runId: string;
  eventType: ReviewEventType;
  reviewer: string;
  note: string;
  previousStatus: string | null;
  newStatus: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

interface RunRow {
  id: string;
  extraction_id: string;
  document_id: string;
  project_id: string;
  document_version: number;
  status: StructureRunStatus;
  model_provider: string | null;
  model_name: string | null;
  prompt_version: string | null;
  parameters: unknown;
  error: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface NodeRow {
  id: string;
  run_id: string;
  parent_id: string | null;
  node_type: StructureNodeType;
  title: string;
  description: string;
  requirement_identifier: string | null;
  source_text: string;
  source_page: number | null;
  source_extraction_unit_id: string | null;
  sort_order: number;
  confidence: string | number | null;
  review_status: ReviewStatus;
  metadata: unknown;
  created_at: string;
  updated_at: string;
}

interface EventRow {
  id: string;
  node_id: string;
  run_id: string;
  event_type: ReviewEventType;
  reviewer: string;
  note: string;
  previous_status: string | null;
  new_status: string | null;
  payload: unknown;
  created_at: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toRun(row: RunRow): StructureExtractionRun {
  return {
    id: row.id,
    extractionId: row.extraction_id,
    documentId: row.document_id,
    projectId: row.project_id,
    documentVersion: row.document_version,
    status: row.status,
    modelProvider: row.model_provider,
    modelName: row.model_name,
    promptVersion: row.prompt_version,
    parameters: asRecord(row.parameters),
    error: row.error,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toNode(row: NodeRow): StructureNode {
  return {
    id: row.id,
    runId: row.run_id,
    parentId: row.parent_id,
    nodeType: row.node_type,
    title: row.title,
    description: row.description,
    requirementIdentifier: row.requirement_identifier,
    sourceText: row.source_text,
    sourcePage: row.source_page,
    sourceExtractionUnitId: row.source_extraction_unit_id,
    sortOrder: row.sort_order,
    confidence: row.confidence === null ? null : Number(row.confidence),
    reviewStatus: row.review_status,
    metadata: asRecord(row.metadata),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toEvent(row: EventRow): StructureReviewEvent {
  return {
    id: row.id,
    nodeId: row.node_id,
    runId: row.run_id,
    eventType: row.event_type,
    reviewer: row.reviewer,
    note: row.note,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    payload: asRecord(row.payload),
    createdAt: row.created_at,
  };
}

export interface CreateStructureRunInput {
  extractionId: string;
  documentId: string;
  projectId: string;
  documentVersion: number;
  modelProvider?: string | null;
  modelName?: string | null;
  promptVersion?: string | null;
  parameters?: Record<string, unknown>;
}

export async function createStructureRun(input: CreateStructureRunInput): Promise<StructureExtractionRun> {
  const rows = (await sql()`
    INSERT INTO structure_extraction_runs
      (extraction_id, document_id, project_id, document_version,
       model_provider, model_name, prompt_version, parameters)
    VALUES
      (${input.extractionId}, ${input.documentId}, ${input.projectId}, ${input.documentVersion},
       ${input.modelProvider ?? null}, ${input.modelName ?? null}, ${input.promptVersion ?? null},
       ${JSON.stringify(input.parameters ?? {})}::jsonb)
    RETURNING *
  `) as RunRow[];
  return toRun(rows[0]);
}

export async function updateStructureRunStatus(
  id: string,
  status: StructureRunStatus,
  error: string | null = null,
): Promise<StructureExtractionRun | null> {
  const rows = (await sql()`
    UPDATE structure_extraction_runs SET
      status = ${status},
      error = ${error},
      started_at = CASE WHEN ${status} = 'PROCESSING' THEN COALESCE(started_at, now()) ELSE started_at END,
      completed_at = CASE WHEN ${status} IN ('COMPLETED', 'FAILED') THEN now() ELSE completed_at END,
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `) as RunRow[];
  return rows.length ? toRun(rows[0]) : null;
}

export async function getStructureRun(id: string): Promise<StructureExtractionRun | null> {
  const rows = (await sql()`SELECT * FROM structure_extraction_runs WHERE id = ${id}`) as RunRow[];
  return rows.length ? toRun(rows[0]) : null;
}

export interface CreateStructureNodeInput {
  runId: string;
  parentId?: string | null;
  nodeType: StructureNodeType;
  title: string;
  description?: string;
  requirementIdentifier?: string | null;
  sourceText?: string;
  sourcePage?: number | null;
  sourceExtractionUnitId?: string | null;
  sortOrder?: number;
  confidence?: number | null;
  metadata?: Record<string, unknown>;
}

export async function createStructureNode(input: CreateStructureNodeInput): Promise<StructureNode> {
  const rows = (await sql()`
    INSERT INTO structure_nodes
      (run_id, parent_id, node_type, title, description, requirement_identifier,
       source_text, source_page, source_extraction_unit_id, sort_order, confidence, metadata)
    VALUES
      (${input.runId}, ${input.parentId ?? null}, ${input.nodeType}, ${input.title},
       ${input.description ?? ""}, ${input.requirementIdentifier ?? null},
       ${input.sourceText ?? ""}, ${input.sourcePage ?? null},
       ${input.sourceExtractionUnitId ?? null}, ${input.sortOrder ?? 0},
       ${input.confidence ?? null}, ${JSON.stringify(input.metadata ?? {})}::jsonb)
    RETURNING *
  `) as NodeRow[];
  return toNode(rows[0]);
}

export async function listStructureNodes(runId: string): Promise<StructureNode[]> {
  const rows = (await sql()`
    SELECT * FROM structure_nodes WHERE run_id = ${runId} ORDER BY sort_order, created_at
  `) as NodeRow[];
  return rows.map(toNode);
}

export interface RecordReviewEventInput {
  nodeId: string;
  runId: string;
  eventType: ReviewEventType;
  reviewer?: string;
  note?: string;
  newStatus?: ReviewStatus | null;
  payload?: Record<string, unknown>;
}

/** Record one human review event and, when newStatus is given, move the node to it. */
export async function recordReviewEvent(input: RecordReviewEventInput): Promise<StructureReviewEvent> {
  let previousStatus: string | null = null;
  if (input.newStatus) {
    const nodes = (await sql()`
      SELECT review_status FROM structure_nodes WHERE id = ${input.nodeId}
    `) as { review_status: ReviewStatus }[];
    previousStatus = nodes.length ? nodes[0].review_status : null;
    await sql()`
      UPDATE structure_nodes SET review_status = ${input.newStatus}, updated_at = now()
      WHERE id = ${input.nodeId}
    `;
  }
  const rows = (await sql()`
    INSERT INTO structure_review_events
      (node_id, run_id, event_type, reviewer, note, previous_status, new_status, payload)
    VALUES
      (${input.nodeId}, ${input.runId}, ${input.eventType}, ${input.reviewer ?? ""},
       ${input.note ?? ""}, ${previousStatus}, ${input.newStatus ?? null},
       ${JSON.stringify(input.payload ?? {})}::jsonb)
    RETURNING *
  `) as EventRow[];
  return toEvent(rows[0]);
}

export async function listReviewEvents(nodeId: string): Promise<StructureReviewEvent[]> {
  const rows = (await sql()`
    SELECT * FROM structure_review_events WHERE node_id = ${nodeId} ORDER BY created_at
  `) as EventRow[];
  return rows.map(toEvent);
}
