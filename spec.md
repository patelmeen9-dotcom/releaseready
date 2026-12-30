# ReleaseReady — Product Specification

**Status:** Approved direction for MVP development  
**Repository:** https://github.com/patelmeen9-dotcom/ReleaseReady  
**Current implementation phase:** Phase 1 — URS/FS document upload and browser persistence

---

## 1. Product Vision

ReleaseReady is a requirements intelligence and change impact analysis platform. It helps teams understand how a Change Request (CR) affects approved requirements, modules, functionalities, dependencies, and test coverage.

The system must produce traceable, evidence-backed findings.

AI-generated conclusions must remain reviewable by a human and must not silently alter approved requirements.

The initial MVP will focus on building a complete document-processing workflow in the browser before introducing production database and cloud storage infrastructure.

---

## 2. Core User Workflow

1. A user creates or opens a project.
2. The user uploads the project's User Requirement Specification (URS) and Functional Specification (FS).
3. ReleaseReady stores the original documents and their metadata in browser-based persistent storage.
4. The system extracts document text, headings, sections, tables, and requirement information.
5. The system identifies the hierarchy: Module → Functionality → Requirement.
6. The user reviews the extracted information and approves or corrects the extracted hierarchy.
7. ReleaseReady chunks the extracted content while preserving document structure and source references.
8. The system generates embeddings using a browser-compatible embedding model.
9. The system stores chunks and embeddings in IndexedDB.
10. A user submits a Change Request.
11. ReleaseReady retrieves relevant requirements using browser-based similarity search.
12. The system produces an evidence-backed impact assessment and suggested test cases.
13. A human reviews and accepts, rejects, or requests further investigation.

---

## 3. Scope and Development Phases

### Phase 1 — Document Upload and Browser Persistence

**Current implementation scope**

**Objective:** Allow a user to upload URS and FS documents to a project and verify that original files and metadata persist in browser storage after refresh.

#### Functional Requirements

- **FR-001:** A project detail page shall display separate upload controls for a URS and an FS.
- **FR-002:** The MVP shall support PDF and DOCX files.
- **FR-003:** A project shall have one active URS and one active FS at a time.
- **FR-004:** A user shall be able to replace either document independently without changing the other document.
- **FR-005:** The system shall validate file extension, MIME type, and configured maximum file size.
- **FR-006:** The system shall store original uploaded files in IndexedDB.
- **FR-007:** The system shall store document metadata in IndexedDB.
- **FR-008:** The UI shall display document type, filename, file size, upload timestamp, and upload status.
- **FR-009:** The UI shall support retry after a failed upload and removal of an uploaded document.
- **FR-010:** The system shall retrieve document metadata and original files after browser refresh and when the user reopens the project.
- **FR-011:** Upload and replacement operations shall not break existing project, change-request, UAT, or release-readiness screens.
- **FR-012:** The system shall not report an upload as successful until the original file and its metadata have both been successfully persisted in IndexedDB.
- **FR-013:** The system shall handle browser storage quota errors and failed storage transactions without reporting false success.
- **FR-014:** Document records shall maintain project association and document type.
- **FR-015:** Replacing a document shall update its active version without affecting the other document type.

#### Phase 1 Non-Goals

- No text extraction or OCR.
- No LLM calls.
- No module/functionality/requirement extraction.
- No chunking or embeddings.
- No vector search or RAG.
- No approval workflow.
- No URL ingestion or website crawling.
- No SQL database integration.
- No external object storage integration.
- No redesign of unrelated frontend pages.

#### Acceptance Criteria

1. A valid PDF or DOCX can be uploaded as URS or FS for an existing project.
2. The original file is stored in IndexedDB.
3. Corresponding metadata is stored in IndexedDB.
4. The document remains visible after browser refresh and project re-entry.
5. Replacing URS does not replace or delete FS, and vice versa.
6. Invalid file types and oversized files are rejected with useful errors.
7. A failed upload does not leave the UI showing a false success state.
8. Removing a document removes its associated browser-stored file and metadata.
9. Existing application build and lint checks pass.
10. Manual verification instructions are documented.

---

### Phase 2 — Document Text Extraction and Hierarchy

**Objective:** Extract meaningful, source-grounded structure from uploaded URS and FS documents.

#### Functional Requirements

- Extract text from supported PDF and DOCX files.
- Preserve page numbers and available section information.
- Identify headings, paragraphs, tables, and requirement identifiers wherever possible.
- Process URS and FS independently while retaining document type and version.
- Identify the hierarchy: Module → Functionality → Requirement.
- Preserve original requirement IDs and original wording wherever present.
- Do not invent IDs, modules, functionalities, or requirement statements.
- Retain source document, version, section, and page references for every extracted item.
- Use structured JSON output with schema validation.
- Store extracted content and structural metadata in IndexedDB.
- Record extraction status, warnings, and failures.
- Allow users to retry failed extraction.
- Flag uncertain or ambiguous classifications for human review.
- Keep original uploaded documents unchanged.
- Avoid creating duplicate extracted records when processing is retried.

#### Extraction Requirements

The extraction process must distinguish between:

1. Original document content.
2. Extracted text.
3. Identified document structure.
4. Identified modules.
5. Identified functionalities.
6. Identified requirements.

The system must retain the relationship between extracted information and its original document location.

OCR shall be used only for scanned or image-based pages where normal text extraction is insufficient.

#### Acceptance Criteria

1. Text can be extracted from supported PDF and DOCX documents.
2. Extracted text retains available page and section references.
3. Requirement identifiers and original wording are preserved wherever present.
4. Extraction failures are recorded and can be retried.
5. Reprocessing does not create duplicate extraction records.
6. Original documents remain unchanged.

---

### Phase 3 — Document Chunking and Embedding Generation

**Objective:** Prepare extracted document content for semantic retrieval without losing its original context.

#### Functional Requirements

- Implement structure-aware semantic chunking rather than relying exclusively on arbitrary fixed-size splitting.
- Create requirement-level chunks and contextual section/table chunks where useful.
- Preserve requirement identifiers, section hierarchy, and source references.
- Associate each chunk with its project, document, document type, document version, and source location.
- Preserve the relationship between chunks and their original extracted content.
- Generate embeddings using a configurable browser-compatible embedding model.
- Store chunks and embeddings in IndexedDB.
- Store embedding model name, dimensions, and processing version with indexed records.
- Make indexing idempotent so retries do not create duplicate chunks or embeddings.
- Support re-indexing when the source document, extraction result, embedding model, or chunking configuration changes.
- Keep structured requirement records logically separate from embedding records.

#### Chunking Principles

1. Prefer logical document boundaries such as requirements, sections, and tables.
2. Avoid splitting a requirement statement unnecessarily.
3. Preserve parent section and module context.
4. Maintain source page and section references.
5. Support configurable chunk sizes and overlap where appropriate.
6. Retain original source text for verification.
7. Do not combine unrelated requirements merely to reach a target chunk size.

#### Embedding Requirements

- Embeddings shall be generated using a browser-compatible model.
- Model selection shall consider browser compatibility, memory consumption, performance, and embedding quality.
- Embedding dimensions and model identifiers shall be recorded.
- Embeddings shall be generated from the stored chunk text.
- The system shall support regeneration when the embedding model changes.
- No external vector database shall be required for the MVP.

#### Acceptance Criteria

1. Extracted content can be converted into structured chunks.
2. Chunk records preserve document and source references.
3. Embeddings can be generated for eligible chunks.
4. Chunks and embeddings persist in IndexedDB.
5. Reprocessing does not create duplicate indexed records.
6. Model and processing metadata can be used to identify outdated embeddings.

---

### Phase 4 — Review and Approval of Extracted Hierarchy

**Objective:** Ensure users control the project structure before it becomes trusted retrieval context.

#### Functional Requirements

- Present extracted modules and their functionalities in a navigable hierarchy.
- Allow users to review, rename, correct, add, remove, and reorganise extracted items.
- Support bulk approval at module level; approving a module approves its assigned functionalities.
- Support rejection and transfer/reassignment of functionalities where appropriate.
- Keep unreviewed, approved, rejected, and changed states explicit.
- Preserve the original extraction and an audit trail of user changes.
- Do not treat unapproved hierarchy as approved project truth.
- Keep approval separate from document upload and extraction status.
- Preserve traceability between approved items and their source document content.

#### Acceptance Criteria

1. Users can review the extracted hierarchy.
2. Users can correct and reorganise extracted items.
3. Approval and rejection states are persisted.
4. Original extraction results remain available for comparison.
5. Unapproved hierarchy is not treated as approved project information.

---

### Phase 5 — Browser-Based Retrieval and RAG

**Objective:** Implement semantic retrieval and context construction without requiring an external vector database.

#### Functional Requirements

- Implement cosine similarity search over stored embeddings.
- Support Top-K retrieval.
- Support filtering by project, document type, document version, module, and functionality.
- Return retrieved chunks with their source references.
- Construct context for future change impact analysis.
- Keep retrieval results traceable to the original URS and FS content.
- Ensure retrieval only uses the relevant project's document information.
- Keep retrieval logic separate from embedding generation and storage.
- Handle missing, outdated, or incompatible embeddings.
- Support retrieval using both semantic similarity and metadata filtering.

#### Browser-Based RAG Architecture

The initial RAG pipeline shall follow this workflow:

1. User submits a query or Change Request.
2. The system generates a query embedding using the selected embedding model.
3. The system retrieves relevant stored chunk embeddings.
4. The system calculates cosine similarity.
5. The system applies project and document metadata filters.
6. The system selects the most relevant Top-K chunks.
7. The system constructs context using retrieved content and source references.
8. The context is passed to the configured LLM for analysis.
9. The response is returned with traceable supporting references.

#### Storage

- Original documents: IndexedDB.
- Extracted content: IndexedDB.
- Structured requirements: IndexedDB.
- Chunks: IndexedDB.
- Embeddings: IndexedDB.
- Similarity search: Browser-based cosine similarity implementation.

An external vector database is not required for this phase.

#### LLM Integration

- LLM integration shall be kept separate from browser storage and retrieval logic.
- Private API credentials must not be exposed in browser code.
- If a remote LLM provider is used, requests requiring secret credentials must go through a secure backend.
- The system must retain the source references used to construct the LLM context.
- LLM responses must not be treated as verified project facts without supporting source evidence.

#### Acceptance Criteria

1. A query can be converted into an embedding.
2. Relevant chunks can be retrieved using cosine similarity.
3. Metadata filters restrict retrieval to the relevant project and documents.
4. Retrieved content includes source references.
5. Context can be constructed from retrieved chunks.
6. Retrieval and context construction work without an external vector database.

---

### Phase 6 — Change Request Impact Analysis

**Objective:** Analyse Change Requests against the approved project requirements and provide evidence-backed impact assessments.

#### Functional Requirements

- Accept and structure a Change Request.
- Retrieve relevant requirements using semantic, keyword, and metadata-filtered search.
- Analyse related modules, functionalities, dependencies, and existing test coverage.
- Classify findings as directly supported, inferred/potential, or insufficient evidence.
- Cite source document, version, section/page, requirement ID, and supporting text.
- Apply deterministic checks to ensure cited IDs and source references exist.
- Suggest test cases linked to affected requirements.
- Require human review before an impact assessment is treated as approved.
- Preserve the relationship between Change Requests, retrieved requirements, impact findings, and suggested test cases.

---

## 4. Architecture Principles

### 4.1 MVP Architecture

- Preserve the existing Next.js App Router frontend; extend it rather than rewriting it.
- Use IndexedDB for original document files and document-processing data.
- Retain the existing LocalStorage implementation for current application data where already used.
- Do not store original document binaries, large extracted datasets, chunks, or embedding vectors in LocalStorage.
- Keep upload, extraction, chunking, embedding, approval, and impact analysis as separate modules/services.
- Keep document-processing logic independent of its storage implementation.
- Keep embeddings logically separate from authoritative structured requirements.
- Use browser-based cosine similarity for MVP retrieval.
- Keep LLM integration separate from browser storage and retrieval.
- Do not expose private API credentials in browser code.
- Make processing operations repeatable and track their status.
- Never claim an operation succeeded unless the required storage or processing operation has succeeded.

### 4.2 Browser Storage Architecture

IndexedDB shall be used for:

- Original uploaded document files.
- Document metadata.
- Document versions.
- Extracted text.
- Extracted document structure.
- Structured requirements.
- Document chunks.
- Embedding vectors.
- Processing status and relevant indexing metadata.

The implementation shall:

- Use a consistent IndexedDB schema.
- Maintain relationships between projects, documents, versions, extracted content, chunks, and embeddings.
- Handle storage quota and transaction failures.
- Avoid unnecessary duplication of original files.
- Support document replacement and deletion.
- Provide appropriate storage error messages.
- Avoid assuming that browser storage is permanent or available across devices.

Browser storage can be cleared by users or browser settings. The MVP shall communicate this limitation where appropriate.

### 4.3 Separation of Concerns

The application shall maintain separate interfaces or services for:

1. Document storage.
2. Document metadata management.
3. Text extraction.
4. Hierarchy identification.
5. Chunking.
6. Embedding generation.
7. Vector retrieval.
8. LLM interaction.
9. Approval management.
10. Change Request impact analysis.

Production storage providers may be introduced later without requiring a rewrite of the core document-processing and retrieval logic.

---

## 5. Infrastructure and Technology Decisions

### 5.1 MVP Technology Stack

| Layer | MVP Technology |
|---|---|
| Frontend | Existing Next.js App Router |
| Language | TypeScript |
| Existing application data | Existing LocalStorage implementation |
| Original document storage | IndexedDB |
| Document metadata | IndexedDB |
| Extracted content | IndexedDB |
| Structured requirements | IndexedDB |
| Chunk storage | IndexedDB |
| Embedding storage | IndexedDB |
| Embedding generation | Browser-compatible embedding model |
| Similarity search | Browser-based cosine similarity |
| LLM integration | Secure backend integration where remote provider credentials are required |

### 5.2 Browser-Based Embedding Model

The embedding model shall be selected after evaluating:

- Browser compatibility.
- Model size and download requirements.
- CPU and memory consumption.
- Inference speed.
- Embedding dimensions.
- Semantic retrieval quality.
- Compatibility with the chosen runtime.

The selected model and its configuration must be documented.

The embedding implementation shall remain independent of the storage and retrieval implementation.

### 5.3 Deferred Production Infrastructure

The following infrastructure is deferred until the browser-based workflow has been implemented and validated:

- Relational database for persistent project and document metadata.
- Cloud object storage for original documents.
- PostgreSQL with pgvector or a dedicated vector database for production retrieval.
- Backend processing services where browser processing is insufficient.
- Server-side embedding generation where required.
- Migration of browser-based data to production infrastructure.

Potential future infrastructure includes:

- Neon PostgreSQL.
- Vercel Blob in private mode.
- PostgreSQL with pgvector.
- A dedicated vector database such as Qdrant or Pinecone.

These are future options, not mandatory dependencies of the active MVP.

### 5.4 Existing Infrastructure Foundation

The initial Neon PostgreSQL and Vercel Blob persistence foundation has already been implemented.

This implementation is retained as deferred production infrastructure.

Requirements:

- Do not make the browser-based MVP upload, extraction, chunking, embedding, or RAG workflow dependent on Neon or Vercel Blob.
- Do not remove existing infrastructure files or dependencies as part of the browser-based MVP implementation.
- Keep deferred infrastructure isolated from the active browser-based workflow.
- Any future integration, migration, or cleanup must be separately planned and authorised.

---

## 6. Data Entities (Conceptual)

### 6.1 Project

- id
- name
- description
- owner/team fields already supported by the application
- created_at
- updated_at

### 6.2 ProjectDocument

- id
- project_id
- document_type (`URS` or `FS`)
- original_filename
- storage_key / IndexedDB record reference
- storage_provider (`indexeddb`)
- mime_type
- file_size_bytes
- document_version
- status (`UPLOADED`, `PROCESSING`, `FAILED`)
- uploaded_at
- updated_at

### 6.3 DocumentExtraction

- id
- document_id
- document_version
- extracted_text
- extraction_status
- extraction_warnings
- extraction_version
- created_at
- updated_at

### 6.4 Module

- id
- project_id
- document_id
- name
- description
- source_reference
- approval_status

### 6.5 Functionality

- id
- module_id
- document_id
- name
- description
- source_reference
- approval_status

### 6.6 Requirement

- id
- project_id
- document_id
- functionality_id (optional)
- original_requirement_id
- requirement_text
- section_reference
- page_reference
- approval_status
- created_at
- updated_at

### 6.7 DocumentChunk

- id
- project_id
- document_id
- document_version
- requirement_id (optional)
- module_id (optional)
- functionality_id (optional)
- chunk_type
- chunk_text
- chunk_index
- section_reference
- page_reference
- chunking_version
- created_at

### 6.8 Embedding

- id
- chunk_id
- model_name
- model_version
- dimensions
- vector_data
- processing_version
- created_at

### 6.9 Approval / ApprovalEvent

- id
- entity_type
- entity_id
- approval_status
- action
- user_reference
- comments
- created_at

### 6.10 Future Entities

Additional entities may be introduced for:

- ChangeRequestImpact.
- SuggestedTestCase.
- RetrievalReference.
- ProcessingJob.
- AuditEvent.

These entities shall be implemented only when required by their corresponding development phase.

---

## 7. Security and Reliability

### 7.1 Document Security

- Validate file extension, MIME type, and file size.
- Do not trust filenames as storage identifiers.
- Use generated document and record identifiers.
- Do not execute uploaded documents.
- Do not expose uploaded document content unnecessarily.
- Ensure documents remain associated with the correct project.
- Avoid logging document contents or sensitive extracted information.

### 7.2 Browser Storage Reliability

- Use IndexedDB transactions for related document and metadata operations.
- Handle failed transactions and storage quota errors.
- Do not report success until the file and metadata are persisted.
- Handle document replacement without accidentally deleting the other document type.
- Ensure deletion removes the associated original file and relevant records according to the defined deletion policy.
- Handle interrupted processing and retries.
- Prevent duplicate extraction, chunking, and embedding records during reprocessing.

### 7.3 RAG Reliability

- Preserve original source references throughout extraction, chunking, and retrieval.
- Do not treat embeddings as authoritative requirement content.
- Keep original requirement text available for verification.
- Validate that retrieved chunks belong to the requested project.
- Record embedding model and processing versions.
- Support re-indexing when source content or processing configuration changes.
- Do not present unsupported AI-generated conclusions as verified facts.

### 7.4 Browser Storage Limitations

IndexedDB is browser-managed storage and may be cleared by the user, browser settings, or storage management policies.

The MVP shall not claim that browser storage provides the same durability, central access control, or backup guarantees as server-side persistence.

Production deployment must introduce suitable server-side persistence and access controls before handling documents that require guaranteed central storage.

---

## 8. Development Workflow and Gates

Use a specification-first workflow:

1. Inspect the current repository and existing implementation.
2. Record assumptions and architecture decisions.
3. Implement only the currently authorised development phase.
4. Run build, lint, and focused tests.
5. Verify the result against the phase acceptance criteria.
6. Record evidence, remaining issues, and the next bounded task.

Additional development rules:

- Do not rewrite existing working frontend functionality unnecessarily.
- Do not implement future phases as part of the current task.
- Do not introduce production infrastructure before it is required by the authorised phase.
- Keep implementation modular and maintainable.
- Explain significant architecture decisions and trade-offs.
- Do not commit or push changes unless explicitly authorised.
- Maintain the Genesis task lifecycle and required review gates.

---

## 9. Current Task Boundary

**The active development scope is Phase 1: URS/FS document upload and browser persistence using IndexedDB.**

The immediate objective is to complete and verify:

1. Uploading PDF and DOCX documents.
2. Storing original files in IndexedDB.
3. Storing document metadata in IndexedDB.
4. Supporting independent URS and FS replacement.
5. Supporting document removal.
6. Restoring uploaded document information after browser refresh and project re-entry.

Do not implement document extraction, OCR, hierarchy generation, chunking, embeddings, vector search, RAG, or approval workflows as part of Phase 1.

Each subsequent phase must be separately reviewed and authorised before implementation.

---

## 10. Architecture Decision Summary

**Decision:** Build the initial ReleaseReady MVP using browser-based document storage and RAG.

**Reason:** Validate the complete document-processing and retrieval workflow before introducing the additional complexity of production database and cloud storage infrastructure.

**MVP architecture:**

- Next.js frontend.
- IndexedDB document and RAG persistence.
- Browser-compatible document extraction.
- Structure-aware chunking.
- Browser-compatible embedding generation.
- Browser-based cosine similarity retrieval.
- Secure backend LLM integration where required.

**Deferred production architecture:**

- SQL database.
- Private cloud object storage.
- Production vector storage and retrieval.
- Server-side processing and centralised persistence.

The core document-processing and RAG services must remain independent of their storage providers so the MVP can evolve into a production architecture without unnecessarily rewriting the application.