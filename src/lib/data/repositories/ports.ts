import type { ChangeRequest, ImpactAssessment, Project, Release, Settings, StoreData, UatCase } from "../types";
import type { ChangeRequestDocumentLink, Document, DocumentChunk, DocumentMetadata, DocumentVersion, EmbeddingMetadata, ProjectDocumentLink, RetrievalReference } from "@/lib/rag/types";
import type { ChangeRequestInput } from "./change-requests";
import type { ImpactInput } from "./impact-assessments";
import type { ProjectInput } from "./projects";
import type { ReleaseInput } from "./releases";
import type { UatInput } from "./uat";

/**
 * Database-agnostic repository ports.
 *
 * Today the only implementations are the pure localStorage-backed transforms
 * in this folder (bound in ./index.ts). Tomorrow a MySQL implementation will
 * satisfy these same interfaces behind API routes / Server Actions, and pages
 * (which only call useData()) will not change.
 *
 * Methods are synchronous transforms over StoreData for the local prototype;
 * the MySQL implementations will expose async equivalents at the store seam
 * in ../store.tsx, not in pages.
 */
export interface ProjectsRepository {
  create(data: StoreData, input: ProjectInput): StoreData;
  update(data: StoreData, id: string, input: ProjectInput): StoreData;
  remove(data: StoreData, id: string): StoreData;
}

export interface ChangeRequestsRepository {
  create(data: StoreData, input: ChangeRequestInput): StoreData;
  update(data: StoreData, id: string, input: Partial<ChangeRequestInput>): StoreData;
  setStatus(data: StoreData, id: string, status: ChangeRequest["status"]): StoreData;
  remove(data: StoreData, id: string): StoreData;
}

export interface ImpactAssessmentsRepository {
  create(data: StoreData, input: ImpactInput): StoreData;
  update(data: StoreData, id: string, input: Partial<ImpactInput>): StoreData;
  remove(data: StoreData, id: string): StoreData;
}

export interface UatRepository {
  create(data: StoreData, input: UatInput): StoreData;
  update(data: StoreData, id: string, input: Partial<UatInput> & { status?: UatCase["status"] }): StoreData;
  setChecklistItem(data: StoreData, caseId: string, itemId: string, checked: boolean): StoreData;
  setStatus(data: StoreData, caseId: string, status: UatCase["status"]): StoreData;
  reset(data: StoreData, caseId: string): StoreData;
  remove(data: StoreData, id: string): StoreData;
}

export interface ReleasesRepository {
  create(data: StoreData, input: ReleaseInput): StoreData;
  update(data: StoreData, id: string, input: Partial<ReleaseInput>): StoreData;
  remove(data: StoreData, id: string): StoreData;
}

export interface SettingsRepository {
  update(data: StoreData, patch: Partial<Settings>): StoreData;
  markNotificationsRead(data: StoreData, ids: string[]): StoreData;
}

/**
 * Future audit/activity port. Interface only — no fake audit system is built
 * for the local prototype. The MySQL phase will append events transactionally
 * with each mutation.
 */
export interface AuditEvent {
  id: string;
  entityType: "project" | "change-request" | "impact-assessment" | "uat-case" | "release" | "document";
  entityId: string;
  action: "created" | "updated" | "deleted" | "status-changed";
  actor: string;
  summary: string;
  occurredAt: string;
}

export interface AuditRepository {
  record(event: Omit<AuditEvent, "id" | "occurredAt">): Promise<void>;
  listForEntity(entityType: AuditEvent["entityType"], entityId: string): Promise<AuditEvent[]>;
}

/**
 * Future RAG ports. Interfaces only — no upload, extraction, chunking,
 * embedding, retrieval, or LLM implementation exists yet, by design.
 */
export interface DocumentsRepository {
  createDocument(doc: Document): Promise<Document>;
  addVersion(version: DocumentVersion): Promise<DocumentVersion>;
  setMetadata(metadata: DocumentMetadata): Promise<void>;
  linkToProject(link: ProjectDocumentLink): Promise<void>;
  linkToChangeRequest(link: ChangeRequestDocumentLink): Promise<void>;
  listChunks(documentVersionId: string): Promise<DocumentChunk[]>;
}

export interface RetrievalPort {
  embedChunks(chunks: DocumentChunk[]): Promise<EmbeddingMetadata[]>;
  search(query: string, projectId: string, limit: number): Promise<RetrievalReference[]>;
}

export type { Project, ChangeRequest, ImpactAssessment, UatCase, Release };
