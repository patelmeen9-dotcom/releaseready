/**
 * RAG extension points — TYPES ONLY. Nothing here is persisted, uploaded,
 * chunked, embedded, or retrieved yet. Do not store documents or embeddings
 * in localStorage; the local RAG prototype will evaluate IndexedDB, and
 * production will store metadata in MySQL with vectors in a vector store.
 */

export interface Document {
  id: string;
  title: string;
  sourceType: "upload" | "link" | "note";
  mimeType?: string;
  currentVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  /** Storage location reference only (object storage / IndexedDB key), never inline content for large files. */
  storageRef: string;
  byteSize: number;
  checksum?: string;
  createdAt: string;
}

export interface DocumentMetadata {
  documentId: string;
  projectId?: string;
  author?: string;
  tags: string[];
  language?: string;
  pageCount?: number;
  extractedAt?: string;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  documentVersionId: string;
  chunkIndex: number;
  text: string;
  tokenCount: number;
  /** Character offsets into the version's extracted text, for citations. */
  startOffset: number;
  endOffset: number;
}

export interface EmbeddingMetadata {
  chunkId: string;
  model: string;
  dimensions: number;
  /** Reference to the vector in the vector store; the vector itself is never stored here. */
  vectorRef: string;
  embeddedAt: string;
}

export interface ProjectDocumentLink {
  projectId: string;
  documentId: string;
  linkedAt: string;
}

export interface ChangeRequestDocumentLink {
  changeRequestId: string;
  documentId: string;
  linkedAt: string;
}

/** A citation from retrieval output back to a source chunk. */
export interface RetrievalReference {
  chunkId: string;
  documentId: string;
  documentVersionId: string;
  score: number;
  excerpt: string;
}

/**
 * AI-generated impact assessment draft. Manual assessments
 * (src/lib/data/types.ts ImpactAssessment) remain the operational fallback;
 * a draft must be human-reviewed before it becomes a real assessment.
 */
export interface AiImpactAssessmentDraft {
  id: string;
  changeRequestId: string;
  projectId: string;
  suggestedRisk: "High" | "Medium" | "Low";
  suggestedModules: string[];
  suggestedComponents: string[];
  suggestedDependencies: string[];
  summary: string;
  references: RetrievalReference[];
  model: string;
  status: "Draft" | "Accepted" | "Rejected";
  createdAt: string;
}
