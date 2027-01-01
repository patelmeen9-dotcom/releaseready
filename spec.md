ReleaseReady — Product Specification
Version: 0.3 (architecture and delivery-state update)
Status: Updated working specification — subject to product-owner review
Repository: https://github.com/patelmeen9-dotcom/ReleaseReady
Last updated: 2026-12-31
Current product objective: Build a traceable requirements-intelligence and change-impact-analysis workflow for URS and FS documents.
Immediate implementation boundary: Complete the application-to-Neon persistence integration, then implement document normalisation and structured interpretation.
Specification maintenance rule: This document preserves the original product requirements and adds the architecture and delivery decisions agreed since the original 658-line specification. Existing requirements FR-001 through FR-015 are retained. A change to an existing requirement must be explicitly reviewed; requirements must not be silently deleted or weakened to shorten this document.

1. Product Vision
ReleaseReady is a requirements intelligence and change impact analysis platform. It helps teams understand how a Change Request (CR) affects approved requirements, modules, functionalities, dependencies, and test coverage.

The system must produce traceable, evidence-backed findings.

AI-generated conclusions must remain reviewable by a human and must not silently alter approved requirements.

ReleaseReady will provide a controlled workflow for uploading URS and FS documents, extracting their content, interpreting the document hierarchy, reviewing and approving the resulting requirements, preparing approved information for retrieval, and analysing Change Requests against that approved information.

The initial implementation uses the existing Next.js application, browser-based document handling, and a Neon PostgreSQL foundation. The application-to-Neon persistence integration is being completed incrementally. The architecture must keep document extraction, interpretation, persistence, review, chunking, retrieval, and impact analysis as separate services or modules so their implementation can evolve without a wholesale rewrite.
1.1 Product principles
1. Traceability first: Every extracted or interpreted item must be traceable to the source document, document version, and available source location.
2. Human authority: AI-generated information is a candidate, not approved project truth, until a human reviews and approves it.
3. No invention: The system must not invent requirement IDs, source pages, quotations, modules, functionalities, or relationships when evidence is missing.
4. Separation of responsibilities: Deterministic code handles work that can be reliably solved with rules; an LLM handles semantic interpretation; validation checks the result; a human approves it.
5. Provider independence: Document interpretation must not depend on one LLM vendor's SDK or response format.
6. Cost discipline: Development and MVP operation must not incur paid subscriptions, paid API usage, or unapproved infrastructure charges. Free-tier limits must be respected. If a free tier is unavailable or exhausted, processing must stop or use a mock/local development mode; it must not silently fall back to paid usage.
7. Incremental delivery: Implement only the authorised phase and preserve working functionality.
8. Honest state reporting: The UI and project records must distinguish implemented, pending, failed, unverified, and approved states.
2. Core User Workflow
The intended end-to-end workflow is:
1. A user creates or opens a project.
2. The user uploads the project's User Requirement Specification (URS) and Functional Specification (FS).
3. ReleaseReady stores the original documents and their metadata. During the current MVP, original document binaries remain in IndexedDB; the target application metadata and processing records are persisted in Neon PostgreSQL as the application persistence integration is completed.
4. The system extracts text from supported PDF and DOCX files and preserves available page, heading, paragraph, table, and source-unit information.
5. The system normalises extracted content into a common representation (DocumentBlock) so that downstream processing does not depend on the source file format.
6. Deterministic preprocessing identifies candidate headings, section boundaries, requirement identifiers, and requirement statements where patterns are available.
7. The interpretation engine sends bounded, relevant document sections to a configured LLM provider through a secure server-side adapter. The LLM proposes the hierarchy: Module → optional Submodule → Functionality → Requirement.
8. ReleaseReady validates the proposed structure against the actual extracted source blocks and records the interpretation run, model, prompt/schema version, and result status.
9. The user reviews, corrects, adds, removes, reassigns, approves, or rejects the proposed hierarchy. Unapproved data is not treated as approved project truth.
10. ReleaseReady chunks approved content while preserving document structure and source references.
11. The system generates embeddings using a configurable browser-compatible embedding model or another explicitly approved implementation.
12. The MVP stores chunks and embeddings in browser storage and performs browser-based similarity search. An external vector database is not required for the MVP.
13. A user submits a Change Request.
14. ReleaseReady retrieves relevant approved requirements using semantic, keyword, and metadata-filtered search.
15. The system produces an evidence-backed impact assessment and suggested test cases.
16. A human reviews and accepts, rejects, or requests further investigation.
3. Scope, Delivery Phases, and Status
3.1 Delivery status as of 2026-12-31
The following status is based on the development history and user-reported results available for this specification. It is not a substitute for the independent acceptance testing defined in this document.
Area	Current status	Notes
Project and existing application screens	Existing implementation	Existing LocalStorage-backed application state must be preserved during integration.
URS/FS upload and browser persistence	Implemented foundation	IndexedDB is used for original document binaries and current browser-side document handling.
PDF text extraction	Working per user confirmation	Uses PDF.js; page-level units are produced. Scanned-page OCR is not implemented.
DOCX text extraction	Working per user confirmation	Uses Mammoth; headings, paragraphs, lists, and tables are represented where the current converter exposes them.
Extraction status and retry records	Implemented in browser-side extraction flow	Existing extraction repository and status model must be preserved.
Neon schema foundation	Migrations applied and schema verified	Migrations 0001–0004 ran against the user's Neon project; all eight expected tables were observed in Neon SQL Editor.
Neon server repositories	Implemented foundation	Repository files exist; user-facing project/document/extraction persistence integration remains pending.
Neon application persistence	Pending integration and independent verification	Do not claim that the frontend is using Neon end-to-end until the manual flow is verified.
Vercel Blob	Deferred / not configured	Do not make current development dependent on a Blob token.
DocumentBlock normalisation	Planned	Next data-processing layer after the persistence integration prerequisite.
Deterministic preprocessing	Planned	Candidate headings, IDs, section boundaries, and requirement statements.
LLM interpretation	Planned	Groq free-tier candidate initially, through a provider-independent interface; subject to model availability, terms, and free usage limits.
Human review UI	Planned	Structure tables and review events exist in the Neon schema foundation; functional workflow is not yet accepted.
Chunking, embeddings, RAG, CR impact analysis	Planned	Preserve the original requirements below.
Phase 1 — Document Upload and Browser Persistence
Objective: Allow a user to upload URS and FS documents to a project and verify that original files and metadata persist in browser storage after refresh.

Status: Implemented foundation. Preserve its requirements and existing working behaviour while completing the subsequent persistence integration.
Functional Requirements
- FR-001: A project detail page shall display separate upload controls for a URS and an FS.
- FR-002: The MVP shall support PDF and DOCX files.
- FR-003: A project shall have one active URS and one active FS at a time.
- FR-004: A user shall be able to replace either document independently without changing the other document.
- FR-005: The system shall validate file extension, MIME type, and configured maximum file size.
- FR-006: The system shall store original uploaded files in IndexedDB during the current browser-storage stage.
- FR-007: The system shall store document metadata in the current persistence layer and maintain the corresponding project and document relationships. During the browser-only stage, metadata is held in IndexedDB; as Neon application persistence is integrated, the server-side relational record becomes the durable application record.
- FR-008: The UI shall display document type, filename, file size, upload timestamp, and upload status.
- FR-009: The UI shall support retry after a failed upload and removal of an uploaded document.
- FR-010: The system shall retrieve document metadata and original files after browser refresh and when the user reopens the project. Once server-side metadata integration is complete, metadata must also be retrievable through the application from Neon.
- FR-011: Upload and replacement operations shall not break existing project, change-request, UAT, or release-readiness screens.
- FR-012: The system shall not report an upload as successful until the original file and its metadata have both been successfully persisted in their required storage locations.
- FR-013: The system shall handle browser storage quota errors, failed storage transactions, and server persistence failures without reporting false success.
- FR-014: Document records shall maintain project association and document type.
- FR-015: Replacing a document shall update its active version without affecting the other document type. Prior document versions must remain traceable according to the version-retention policy.
Phase 1 Non-Goals
- No URL ingestion or website crawling.
- No redesign of unrelated frontend pages.
- No migration of original document binaries to cloud object storage in the current integration task.
- No assumption that browser storage provides cross-device or central durability.
Text extraction has since been implemented as a separate capability and is covered in Phase 2; it is no longer a Phase 1 non-goal for the product as a whole.
Acceptance Criteria
1. A valid PDF or DOCX can be uploaded as URS or FS for an existing project.
2. The original file is stored in IndexedDB during the current browser-storage stage.
3. Corresponding metadata is stored and associated with the correct project and document type.
4. The document remains visible after browser refresh and project re-entry.
5. Replacing URS does not replace or delete FS, and vice versa.
6. Invalid file types and oversized files are rejected with useful errors.
7. A failed upload does not leave the UI showing a false success state.
8. Removing a document removes its associated browser-stored file and relevant metadata according to the deletion policy.
9. Existing application build and lint checks pass as implementation gates; final functional acceptance is performed independently by the product owner.
10. Manual verification instructions are documented.
11. After Neon application integration is completed, project and document metadata can be read back from Neon through the application and match the relevant browser document record.
Phase 1B — Server-Side Application Persistence Integration
Objective: Connect the existing application workflows to the Neon PostgreSQL schema foundation while preserving original document binaries in IndexedDB during this milestone.

Status: Database schema migrations are applied to the user's Neon project and all eight expected tables were verified through Neon SQL Editor. The user-facing application-to-Neon persistence flow remains pending implementation and independent acceptance.
Functional Requirements
- FR-092: The application shall persist project records in Neon PostgreSQL through server-side application routes/repositories.
- FR-093: The application shall persist project document metadata and document-version records in Neon PostgreSQL while retaining the relationship to the original IndexedDB file during the current MVP stage.
- FR-094: After successful text extraction, the application shall persist extraction-run metadata in Neon PostgreSQL.
- FR-095: The application shall persist individual extraction units in Neon PostgreSQL with their source document, version, sequence, and page/section information where available.
- FR-096: The application shall persist interpretation runs, structure nodes, and review events in the corresponding Neon tables when those capabilities are implemented.
- FR-097: All Neon database access shall occur server-side; database credentials shall never be exposed to browser code.
- FR-098: The application shall preserve original PDF/DOCX binaries in IndexedDB for this milestone. Moving binaries to Vercel Blob or another object store requires a separate authorised task and migration plan.
- FR-099: Database writes and retries shall preserve project/document/version relationships and shall not create duplicate active extraction records for the same document version and processing run.
- FR-100: A missing Vercel Blob token shall not prevent a database-only operation from connecting to Neon or persisting relational records.
- FR-101: The transition from existing LocalStorage/IndexedDB state to Neon shall preserve existing user data and existing project, Change Request, UAT, and release-readiness functionality. No destructive migration or silent data loss is permitted.
Acceptance Criteria
1. A project created through the application can be read back through the application after refresh using Neon-backed persistence.
2. URS and FS metadata and version history are persisted in Neon and remain associated with the correct project and IndexedDB file reference.
3. A successfully extracted PDF or DOCX produces an extraction record and associated extraction-unit rows in Neon.
4. Failed extraction or failed database persistence is reported accurately and can be retried without corrupting the original document.
5. Database operation does not require Vercel Blob configuration.
6. Existing browser upload and extraction behaviour remains functional during the transition.
7. The product owner independently verifies the application flow and checks corresponding records in Neon SQL Editor.
Implementation Boundary
This phase does not move original document binaries to cloud object storage, implement LLM interpretation, generate embeddings, or introduce RAG. Muse may perform focused implementation checks, but independent functional acceptance belongs to the product owner.
Phase 2 — Document Text Extraction, Normalisation, and Interpretation
Objective: Extract meaningful source content from uploaded URS and FS documents, normalise it into a common representation, and produce a structured, evidence-backed hierarchy.

Status: PDF and DOCX text extraction are working per user confirmation. Normalisation, deterministic preprocessing, and LLM-assisted hierarchy interpretation remain planned.
2.1 Raw Document Extraction Requirements
- FR-016: The system shall extract text from supported PDF and DOCX files.
- FR-017: The system shall preserve page numbers and available section information.
- FR-018: The system shall identify headings, paragraphs, tables, lists, and requirement identifiers wherever the source format and extraction library make that information available.
- FR-019: The system shall process URS and FS independently while retaining document type and document version.
- FR-020: The system shall preserve original requirement IDs and original wording wherever present.
- FR-021: The system shall not invent requirement IDs, modules, functionalities, source pages, quotations, or requirement statements.
- FR-022: The system shall retain source document, version, source extraction unit, section, and page references for every extracted or interpreted item wherever those references are available.
- FR-023: The system shall record extraction status, warnings, failures, and processing duration.
- FR-024: The system shall allow users to retry failed extraction without changing the original uploaded document.
- FR-025: Reprocessing shall not create duplicate active extraction records for the same document version and processing configuration. Prior runs may be retained for traceability.
- FR-026: The system shall flag pages with no selectable text. OCR for scanned or image-based pages is deferred and shall be added only through a separately approved implementation.
- FR-027: The system shall retain the relationship between extracted information and its original document location.
2.2 Document Normalisation Requirements
- FR-028: The system shall convert PDF and DOCX extraction results into a common DocumentBlock representation for downstream processing.
- FR-029: Each block shall preserve a stable block identifier, project, document, document version, extraction run/unit reference, sequence, content type, exact source text, and available page/section information.
- FR-030: The normalisation layer shall preserve existing source information and shall not silently rewrite or discard raw extracted text.
- FR-031: The normalisation layer shall represent unavailable source attributes as null or unknown rather than fabricate values.
- FR-032: PDF page-level extraction units shall be supported even where reliable paragraph, heading, or table reconstruction is not available. The system shall not claim layout fidelity that the extractor has not established.
- FR-033: DOCX heading, paragraph, list, and table information shall be preserved where the DOCX extraction output exposes it.
- FR-034: Normalisation shall be deterministic and repeatable for the same extraction result and normalisation version.
2.3 Deterministic Preprocessing Requirements
- FR-035: The system shall identify candidate numbered headings and section boundaries using deterministic rules where possible.
- FR-036: The system shall identify candidate requirement identifiers using configurable patterns without assuming that every identifier-like string is a valid requirement.
- FR-037: The system shall identify candidate requirement statements using configurable linguistic patterns and structural context. A candidate shall not automatically be treated as a confirmed requirement.
- FR-038: The system shall preserve heading paths and surrounding context when preparing a section for semantic interpretation.
- FR-039: Deterministic preprocessing shall be independently testable and shall not require an LLM call.
2.4 LLM-Assisted Interpretation Requirements
- FR-040: The system shall interpret selected document sections to propose the hierarchy Module → optional Submodule → Functionality → Requirement.
- FR-041: The system shall preserve original requirement identifiers and exact source wording separately from any normalised description or interpretation.
- FR-042: Every proposed structure node shall reference one or more existing source block identifiers. Source page references shall be derived from verified source records, not trusted solely because an LLM returned them.
- FR-043: The system shall require source evidence for every proposed requirement and material hierarchy relationship. Missing evidence shall be represented as uncertain or unsupported.
- FR-044: The system shall return schema-constrained structured output and validate the response against the application's own runtime schema before persistence.
- FR-045: The system shall mark ambiguous classifications and unsupported relationships for human review rather than silently guessing.
- FR-046: The system shall process bounded document sections or chunks with their required parent-heading context; it shall not blindly submit an entire large document in a single request.
- FR-047: The system shall record provider name, model name, prompt version, output-schema version, processing configuration, request status, and usage metadata where available for every interpretation run.
- FR-048: The system shall keep interpretation logic independent of any single provider SDK, API endpoint, or model-specific response structure.
- FR-049: The system shall not automatically modify approved requirements when a later interpretation run produces a different result.
- FR-050: The system shall distinguish raw extraction, normalised source blocks, deterministic candidates, AI-proposed structure, and human-approved structure as separate data states.
Extraction and Interpretation Data Distinctions
The system must distinguish between:
1. Original document content.
2. Raw extracted text and extraction units.
3. Normalised document blocks.
4. Deterministically identified candidates (headings, IDs, and requirement statements).
5. AI-proposed document structure.
6. Human-reviewed and approved structure.
The system must retain provenance between every derived item and the original document location.
Phase 2 Acceptance Criteria
1. Text can be extracted from supported PDF and DOCX documents.
2. Extracted text retains available page and section references.
3. Requirement identifiers and original wording are preserved wherever present.
4. Extraction failures are recorded and can be retried.
5. Reprocessing is idempotent for the same document version and processing configuration.
6. Original documents remain unchanged.
7. PDF and DOCX output can be represented as common DocumentBlocks without losing source references.
8. Deterministic preprocessing produces repeatable candidate headings and requirement identifiers.
9. The interpretation engine can process a synthetic URS/FS section through a configured provider adapter or mock adapter.
10. Returned structure passes runtime schema validation and every proposed requirement references an existing source block.
11. Invalid, incomplete, or unsupported model output is rejected or flagged; it is not silently persisted as approved information.
12. Provider/model/prompt/schema metadata is recorded for each interpretation run.
13. The user can distinguish extraction success from interpretation success.
Phase 3 — Review and Approval of Extracted Hierarchy
Objective: Ensure users control the project structure before it becomes trusted retrieval context.

Status: Planned. The Neon schema foundation includes structure nodes and review-event tables; the functional review workflow and UI are not yet accepted.
Functional Requirements
- FR-051: The system shall present extracted modules and their functionalities in a navigable hierarchy, including optional submodules where identified.
- FR-052: Users shall be able to review, rename, correct, add, remove, and reorganise proposed extracted items.
- FR-053: Users shall be able to correct parent-child relationships and reassign functionalities where appropriate.
- FR-054: The system shall support bulk approval at module level; approving a module shall approve only the eligible descendants included in that approval action, according to the defined review rules.
- FR-055: The system shall support rejection of proposed items and record the reason where provided.
- FR-056: The system shall keep unreviewed, approved, rejected, and changed states explicit.
- FR-057: The system shall preserve the original extraction and interpretation output and maintain an audit trail of human changes.
- FR-058: Unreviewed or rejected hierarchy shall not be treated as approved project truth or used as authoritative retrieval context.
- FR-059: Approval shall remain separate from document upload, raw extraction, and interpretation-run status.
- FR-060: The system shall preserve traceability between approved items and their source document content.
- FR-061: A new interpretation run shall not silently overwrite an existing approved structure. Differences shall be presented for review or stored as a new candidate version.
Acceptance Criteria
1. Users can review the extracted hierarchy.
2. Users can correct and reorganise extracted items.
3. Approval and rejection states are persisted.
4. Original extraction and interpretation results remain available for comparison.
5. Unapproved hierarchy is not treated as approved project information.
6. Review actions are attributable and auditable.
7. Reprocessing does not destroy or silently modify previously approved structure.
Phase 4 — Document Chunking and Embedding Generation
Objective: Prepare approved document content for semantic retrieval without losing its original context.

Status: Planned. This phase follows review and approval so that unapproved AI interpretations do not become trusted retrieval content.
Functional Requirements
- FR-062: The system shall implement structure-aware semantic chunking rather than relying exclusively on arbitrary fixed-size splitting.
- FR-063: The system shall create requirement-level chunks and contextual section/table chunks where useful.
- FR-064: The system shall preserve requirement identifiers, section hierarchy, and source references.
- FR-065: Each chunk shall be associated with its project, document, document type, document version, approved structure version, and source location.
- FR-066: The system shall preserve the relationship between chunks and their original extracted content and approved structure nodes.
- FR-067: The system shall generate embeddings using a configurable browser-compatible embedding model for the initial browser-based retrieval implementation.
- FR-068: The system shall store chunks and embeddings in IndexedDB for the initial browser-based retrieval implementation, unless a separately approved architecture change is made.
- FR-069: The system shall store embedding model name, dimensions, and processing version with indexed records.
- FR-070: Indexing shall be idempotent so retries do not create duplicate chunks or embeddings.
- FR-071: The system shall support re-indexing when the source document, extraction result, approved structure, embedding model, or chunking configuration changes.
- FR-072: Structured requirement records shall remain logically separate from chunk and embedding records.
Chunking Principles
1. Prefer logical document boundaries such as requirements, sections, and tables.
2. Avoid splitting a requirement statement unnecessarily.
3. Preserve parent section and module context.
4. Maintain source page and section references.
5. Support configurable chunk sizes and overlap where appropriate.
6. Retain original source text for verification.
7. Do not combine unrelated requirements merely to reach a target chunk size.
8. Do not chunk unapproved structure as trusted project knowledge.
Embedding Requirements
- Embeddings shall be generated using a browser-compatible model for the initial MVP unless a separately approved alternative is adopted.
- Model selection shall consider browser compatibility, memory consumption, performance, and embedding quality.
- Embedding dimensions and model identifiers shall be recorded.
- Embeddings shall be generated from the stored chunk text.
- The system shall support regeneration when the embedding model changes.
- No external vector database shall be required for the MVP.
Acceptance Criteria
1. Approved extracted content can be converted into structured chunks.
2. Chunk records preserve document, structure, and source references.
3. Embeddings can be generated for eligible chunks.
4. Chunks and embeddings persist in the selected MVP browser storage.
5. Reprocessing does not create duplicate indexed records.
6. Model and processing metadata can be used to identify outdated embeddings.
Phase 5 — Browser-Based Retrieval and RAG
Objective: Implement semantic retrieval and context construction without requiring an external vector database.

Status: Planned.
Functional Requirements
- FR-073: The system shall implement cosine similarity search over stored embeddings.
- FR-074: The system shall support Top-K retrieval.
- FR-075: The system shall support filtering by project, document type, document version, module, functionality, and approval state.
- FR-076: The system shall return retrieved chunks with their source references.
- FR-077: The system shall construct context for Change Request impact analysis.
- FR-078: Retrieval results shall remain traceable to the original URS and FS content.
- FR-079: Retrieval shall use only the relevant project's approved document information.
- FR-080: Retrieval logic shall remain separate from embedding generation and storage.
- FR-081: The system shall handle missing, outdated, or incompatible embeddings.
- FR-082: The system shall support retrieval using both semantic similarity and metadata filtering.
Browser-Based RAG Architecture
The initial RAG pipeline shall follow this workflow:
1. A user submits a query or Change Request.
2. The system generates a query embedding using the selected embedding model.
3. The system retrieves relevant stored chunk embeddings.
4. The system calculates cosine similarity.
5. The system applies project and document metadata filters.
6. The system selects the most relevant Top-K chunks.
7. The system constructs context using retrieved content and source references.
8. The context is passed to the configured LLM through the server-side provider abstraction for analysis.
9. The response is returned with traceable supporting references.
10. The response is marked as AI-generated and remains subject to human review.
Storage
- Original documents: IndexedDB during the current browser-storage stage.
- Extracted content and extraction units: Neon PostgreSQL as application persistence integration is completed; browser-side working copies may remain during transition.
- Normalised source blocks: persisted with source references in the approved application persistence design.
- Structured interpretation runs and hierarchy nodes: Neon PostgreSQL.
- Review events: Neon PostgreSQL.
- Chunks: IndexedDB for the initial browser-based retrieval implementation.
- Embeddings: IndexedDB for the initial browser-based retrieval implementation.
- Similarity search: browser-based cosine similarity implementation.
An external vector database is not required for this phase. PostgreSQL with pgvector or a dedicated vector database may be evaluated later, but is not part of the current MVP commitment.
LLM Integration
- LLM integration shall be kept separate from browser storage and retrieval logic.
- Private API credentials must not be exposed in browser code.
- Requests requiring secret credentials must go through a secure backend.
- The system must retain the source references used to construct the LLM context.
- LLM responses must not be treated as verified project facts without supporting source evidence.
- The LLM provider shall be configurable through a provider-independent interface.
Acceptance Criteria
1. A query can be converted into an embedding.
2. Relevant chunks can be retrieved using cosine similarity.
3. Metadata filters restrict retrieval to the relevant project and approved documents.
4. Retrieved content includes source references.
5. Context can be constructed from retrieved chunks.
6. Retrieval and context construction work without an external vector database.
7. AI-generated analysis is distinguishable from approved requirements and remains reviewable.
Phase 6 — Change Request Impact Analysis
Objective: Analyse Change Requests against the approved project requirements and provide evidence-backed impact assessments.

Status: Planned.
Functional Requirements
- FR-083: The system shall accept and structure a Change Request.
- FR-084: The system shall retrieve relevant requirements using semantic, keyword, and metadata-filtered search.
- FR-085: The system shall analyse related modules, functionalities, dependencies, and existing test coverage.
- FR-086: The system shall classify findings as directly supported, inferred/potential, or insufficient evidence.
- FR-087: The system shall cite source document, version, section/page, requirement ID, and supporting text.
- FR-088: Deterministic checks shall ensure cited IDs and source references exist.
- FR-089: The system shall suggest test cases linked to affected requirements.
- FR-090: Human review shall be required before an impact assessment is treated as approved.
- FR-091: The system shall preserve the relationship between Change Requests, retrieved requirements, impact findings, and suggested test cases.
4. Architecture Principles
4.1 Application Architecture
- Preserve the existing Next.js App Router frontend; extend it rather than rewriting it.
- Use TypeScript for application and document-processing code.
- Retain existing LocalStorage functionality where it currently supports unrelated application state, until a separately planned migration is authorised.
- Keep original document binaries in IndexedDB during the current MVP stage.
- Do not store original document binaries, large extracted datasets, chunks, or embedding vectors in LocalStorage.
- Use Neon PostgreSQL for durable relational application records as the application persistence integration is completed.
- Keep Vercel Blob deferred until private object storage is separately configured and authorised.
- Keep upload, extraction, normalisation, preprocessing, interpretation, validation, approval, chunking, embedding, retrieval, and impact analysis as separate modules/services.
- Keep document-processing logic independent of its storage implementation.
- Keep embeddings logically separate from authoritative structured requirements.
- Use browser-based cosine similarity for MVP retrieval.
- Keep LLM integration separate from browser storage and retrieval.
- Do not expose private API credentials in browser code.
- Make processing operations repeatable and track their status.
- Never claim an operation succeeded unless the required storage or processing operation has succeeded.
4.2 Storage Responsibilities
The intended MVP storage responsibilities are:
Data	Storage	Status / notes
Existing legacy application state	Existing LocalStorage implementation	Preserve; migrate only through a separately authorised plan.
Original uploaded PDF/DOCX binaries	IndexedDB	Current implementation; cloud object storage deferred.
Project metadata	Neon PostgreSQL target	Schema exists; app integration pending. Existing browser project state must be preserved during transition.
Document metadata and versions	Neon PostgreSQL target	Schema exists; app integration pending.
Extraction runs and extraction units	Neon PostgreSQL target	Schema exists; app integration pending.
Structure interpretation runs and nodes	Neon PostgreSQL target	Schema exists; app integration pending.
Review events	Neon PostgreSQL target	Schema exists; UI/workflow integration pending.
Document chunks	IndexedDB for MVP	Planned.
Embeddings	IndexedDB for MVP	Planned.
Original-file cloud storage	Private Vercel Blob or another approved private store	Deferred; do not require a token for current database work.
IndexedDB is browser-managed storage and may be cleared by the user, browser settings, or storage management policies. The MVP shall communicate this limitation where appropriate. A local browser file is not automatically available to another device or a server process; any future server-side processing must receive the necessary content through an authorised backend flow or use approved object storage.
4.3 Separation of Concerns
The application shall maintain separate interfaces or services for:
1. Document storage.
2. Document metadata management.
3. Text extraction.
4. Document normalisation.
5. Deterministic preprocessing.
6. Hierarchy interpretation.
7. Source and schema validation.
8. Chunking.
9. Embedding generation.
10. Vector retrieval.
11. LLM interaction.
12. Approval management.
13. Change Request impact analysis.
Production storage providers may be introduced or changed without requiring a rewrite of the core document-processing and retrieval logic.
4.4 Interpretation Pipeline Responsibilities
The interpretation pipeline shall use the following responsibility boundaries:
1. Extraction: Read the document and preserve text/source units. It does not decide the business meaning of every passage.
2. Normalisation: Convert format-specific units into a common DocumentBlock representation while retaining provenance.
3. Deterministic preprocessing: Identify patterns that can be found reliably through code, such as numbered headings and requirement-ID candidates.
4. LLM interpretation: Infer semantic hierarchy and classify candidate requirements using the supplied section context. The LLM proposes; it does not approve.
5. Validation: Verify schema, source-block references, evidence, identifiers, and permitted relationships.
6. Human review: Accept, correct, reject, or request investigation. Only approved information becomes trusted project knowledge.
Not every task shall be sent to an LLM. Deterministic processing should be used where it is sufficiently reliable and easier to test.
5. Infrastructure and Technology Decisions
5.1 Current Technology Stack
Layer	Technology / decision	Status
Frontend	Existing Next.js App Router	Existing
Language	TypeScript	Existing
UI	Existing application components; preserve working screens	Existing
Legacy application data	Existing LocalStorage implementation	Existing; migration not authorised by this specification
Original document storage	IndexedDB	Existing
PDF extraction	PDF.js	Working per user confirmation
DOCX extraction	Mammoth	Working per user confirmation
Database	Neon PostgreSQL	Project created; migrations applied and schema verified
Database driver	@neondatabase/serverless	Existing
Database schema management	Existing SQL migration runner and db/migrations/*.sql	Existing
Private object storage	Vercel Blob	Deferred; not required for current task
Runtime validation	Zod or an equivalent existing runtime-schema validator	Use existing dependency if present; add only if justified
LLM integration	Provider-independent server-side adapter	Planned
Initial hosted LLM candidate	Groq free developer tier, subject to current availability, terms, model support, and free limits	Proposed initial provider; not yet integrated
Embedding generation	Browser-compatible embedding model	Planned; choose after evaluation
Similarity search	Browser-based cosine similarity	Planned
Vector database	Not required for MVP	Deferred
5.2 Neon PostgreSQL Foundation
The following database foundation has been implemented and applied to the user's Neon project:
- projects
- project_documents
- project_document_versions
- document_extractions
- extraction_units
- structure_extraction_runs
- structure_nodes
- structure_review_events
The user independently verified these eight tables in Neon SQL Editor after the migrations completed.

The existing migrations are:
- 0001_project_documents.sql
- 0002_projects_and_document_versions.sql
- 0003_document_extractions.sql
- 0004_structure_extraction.sql
The server-side Neon driver and repositories are part of the existing foundation. The schema being present in Neon does not prove that the application frontend is already using Neon for all project, document, and extraction operations.
Database integration requirements
- The application shall use server-side routes/repositories for Neon access.
- The database connection string shall remain server-side and must never be exposed with a NEXT_PUBLIC_ prefix.
- The existing Neon serverless driver and SQL migration approach shall be reused unless a technical limitation is demonstrated.
- Database and Blob configuration shall be independently validated; a missing Blob token must not prevent a database-only operation from connecting.
- Migrations shall be repeatable where their implementation specifies idempotency and shall fail clearly on errors.
- Do not create duplicate tables or repositories when an existing implementation already fulfils the requirement.
- Do not claim live Neon verification unless a real connection was made.
- Do not run or create destructive migrations without explicit review and authorisation.
- Keep project/document IDs and existing project slugs compatible with the current application where applicable.
5.3 Browser-Based Embedding Model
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
5.4 LLM Provider Architecture
The LLM integration shall use a provider-independent interface. The interpretation service shall depend on the application's interface, not directly on a vendor SDK.

The initial provider is proposed to be Groq's free developer tier. The initial model candidate may be openai/gpt-oss-20b only if it is currently available on the free tier and supports the required structured-output mode. Model availability and free limits must be checked at implementation time rather than assumed by this specification.

Requirements:
- Provider selection shall be controlled through server-side configuration.
- The API key shall be stored in a local server-only environment file during development and in secure server environment configuration when deployed.
- API keys shall never be committed to source control, exposed to browser JavaScript, returned by API routes, or written to logs.
- The LLM adapter shall accept system instructions, user content, and an output schema, and return structured content plus provider/model/request metadata where available.
- Provider-specific response handling shall remain inside the adapter.
- The interpretation engine shall validate every response independently of the provider's structured-output feature.
- The architecture shall allow a future adapter for OpenAI GPT, Gemini, Azure OpenAI, or another provider without rewriting document normalisation or interpretation rules.
- The system shall not automatically switch to a paid provider or paid model when a free limit is reached.
- If no eligible free provider is available, development shall use a mock adapter or a separately approved local model experiment.
5.5 Zero-Cost Development Constraint
The project shall be developed without purchased subscriptions or unapproved API/model charges.
- Prefer genuinely free plans and locally executable tools.
- Check the provider's current free-tier eligibility, rate limits, model availability, retention terms, and data-use terms before use.
- Configure no paid fallback or automatic billing escalation.
- Stop or return a clear quota/rate-limit state when the free allowance is exhausted.
- Do not create paid GPU instances or fine-tuning jobs.
- Do not start a paid trial or enable billing without explicit product-owner approval.
- Keep mock implementations available so the application can be developed and reviewed without consuming API credits.
- Record any free-tier limitations that affect the MVP.
5.6 Deferred Production Infrastructure and Model Training
The following remain deferred unless separately reviewed and authorised:
- Migration of original document binaries from IndexedDB to private cloud object storage.
- Vercel Blob integration.
- PostgreSQL with pgvector or a dedicated vector database for production retrieval.
- Server-side embedding generation where required.
- Distributed/background document processing.
- Local or cloud fine-tuning of open-weight models using LoRA/QLoRA.
- Training a foundation model from scratch.
- Advanced multi-tenant security and enterprise privacy controls.
The application may later compare a hosted model with an open-weight local model. Fine-tuning is not an MVP requirement and shall only be considered after a verified evaluation dataset demonstrates a material gap that prompting, deterministic processing, and validation do not adequately solve.
6. Data Entities and Database Model (Conceptual)
The conceptual entities below describe the information ReleaseReady must manage. They do not require every concept to be represented by a separate SQL table. The current Neon structure uses a self-referencing structure_nodes table for the hierarchy.
6.1 Project
- id
- name
- description
- owner/team fields already supported by the application
- created_at
- updated_at
6.2 ProjectDocument
- id
- project_id
- document_type (URS or FS)
- original_filename
- storage_key / IndexedDB record reference
- storage_provider (currently indexeddb for original file binaries)
- mime_type
- file_size_bytes
- document_version
- status (UPLOADED, PROCESSING, FAILED, or the existing equivalent lifecycle values)
- uploaded_at
- updated_at
A project may have one active URS and one active FS at a time. Historical versions must remain traceable according to the version-retention policy.
6.3 ProjectDocumentVersion
- id
- document_id
- project_id
- document_version
- original filename and file metadata required for history
- storage reference
- content fingerprint/checksum where implemented
- created_at
6.4 DocumentExtraction
- id
- document_id
- document_version
- extracted text (optional compatibility/materialised field; individual extraction units remain the canonical page/section records)
- extraction status
- extraction warnings
- extraction version
- total pages and pages with text where applicable
- processing duration
- error information suitable for display (without secrets)
- created_at
- updated_at
6.5 ExtractionUnit
- id
- extraction_id
- source unit kind (page, heading, paragraph, table, list, or supported equivalent)
- label
- sequence / page number where available
- exact extracted text
- source metadata
6.6 DocumentBlock
- id / stable block identifier
- project_id
- document_id
- document_version
- extraction_id
- extraction_unit_id or equivalent source reference
- sequence
- content_type
- exact source text
- page number where available
- heading path / section reference where available
- normalisation version
- created timestamp
DocumentBlocks are a common processing representation. They must not replace or destroy raw extraction units.
6.7 StructureExtractionRun
- id
- project_id
- document_id
- document_version
- extraction/source reference
- provider name
- model name
- prompt version
- schema version
- processing configuration and parameters
- status
- warnings and error details safe for storage
- usage metadata where available
- created_at
- updated_at
6.8 StructureNode (Module, Submodule, Functionality, Requirement)
- id
- run_id / structure version reference
- project_id
- document_id
- document_version
- parent_id (self-reference)
- node type (MODULE, SUBMODULE, FUNCTIONALITY, REQUIREMENT or equivalent controlled values)
- name/title
- description / interpreted text
- exact source_text or evidence text
- source_block_id and any additional source block references
- source_page where derived from verified source data
- requirement_identifier where present in the source
- confidence/uncertainty metadata where useful
- review status
- node metadata
- created_at
- updated_at
The hierarchy is stored as queryable relational rows with parent-child relationships, not as one opaque JSON tree. JSONB may be used for non-authoritative metadata, parameters, warnings, and event payloads.
6.9 Logical Structure Entity Projections
The original conceptual entities Module, Functionality, and Requirement remain distinct product concepts even though the current Neon schema stores them as typed rows in the self-referencing structure_nodes table. An optional Submodule level is supported between Module and Functionality.
Module
- id
- project_id
- document_id
- name
- description
- source_reference
- approval_status
Functionality
- id
- module_id (or appropriate parent structure node)
- document_id
- name
- description
- source_reference
- approval_status
Requirement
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
These are logical entity projections, not a requirement to create separate SQL tables. The database implementation shall continue to use the existing structure_nodes representation unless an approved schema change is made.
6.10 DocumentChunk
- id
- project_id
- document_id
- document_version
- approved structure version / node reference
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
6.11 Embedding
- id
- chunk_id
- model_name
- model_version
- dimensions
- vector_data
- processing_version
- created_at
6.12 Approval / ApprovalEvent
- id
- entity_type
- entity_id
- approval_status
- action
- user_reference
- comments
- source/run/version context where applicable
- created_at
The current Neon schema includes structure_review_events for append-only review history.
6.13 Future Entities
Additional entities may be introduced for:
- ChangeRequestImpact.
- SuggestedTestCase.
- RetrievalReference.
- ProcessingJob.
- AuditEvent.
These entities shall be implemented only when required by their corresponding development phase.
7. Security, Privacy, and Reliability
7.1 Document Security
- Validate file extension, MIME type, and file size.
- Do not trust filenames as storage identifiers.
- Use generated document and record identifiers.
- Do not execute uploaded documents.
- Do not expose uploaded document content unnecessarily.
- Ensure documents remain associated with the correct project.
- Avoid logging document contents or sensitive extracted information.
- Treat document content as untrusted input. Text inside a document must not override system instructions or application policy.
7.2 Baseline LLM/API Security — Required from the First Hosted Call
- API keys and provider credentials shall remain server-side.
- No secret shall use a NEXT_PUBLIC_ environment variable.
- No API key, connection string, raw document text, complete prompt, or sensitive model response shall be written to ordinary application logs.
- Hosted model testing shall use synthetic documents by default.
- Actual customer or confidential documents shall not be sent to a hosted free-tier provider until the provider's current data-use, retention, and processing terms have been reviewed and the data owner has explicitly authorised that use.
- The application shall enforce maximum request/document section sizes and provider rate-limit handling.
- The application shall treat uploaded document text as untrusted data and defend against prompt-injection instructions embedded in documents.
- The application shall not automatically retry in a way that creates unbounded API usage.
- When a free-tier limit is reached, the system shall stop and present a clear state; it shall not fall back to paid usage.
7.3 Advanced Privacy and Tenant Controls — Post-MVP
The following are planned for a later security milestone, but must be considered in architecture decisions now:
- Personally identifiable information (PII) and sensitive-data detection/redaction.
- Customer/tenant isolation and tenant-scoped database access.
- Role-based access control (RBAC).
- Encryption and key-management review.
- Configurable retention and deletion policies.
- Data export and deletion workflows.
- Detailed audit logging of access and processing.
- Consent and data-processing configuration.
- Provider-specific retention controls, including zero-data-retention options where available and appropriate.
- Security review of file uploads, document parsing, URLs, and external content.
Post-MVP status does not permit unsafe use of confidential data during MVP. The baseline controls above remain mandatory.
7.4 Browser Storage Reliability
- Use IndexedDB transactions for related document and metadata operations.
- Handle failed transactions and storage quota errors.
- Do not report success until the file and its required metadata are persisted.
- Handle document replacement without accidentally deleting the other document type.
- Ensure deletion removes the associated original file and relevant records according to the defined deletion policy.
- Handle interrupted processing and retries.
- Prevent duplicate extraction, chunking, and embedding records during reprocessing.
7.5 Database and Server Reliability
- Use server-side access for Neon operations.
- Validate input at API boundaries.
- Enforce project/document relationships and foreign-key constraints.
- Handle database failures without reporting false success.
- Use transactions for logically related writes where appropriate.
- Make retryable operations idempotent.
- Do not expose raw database errors or connection information to users.
- Keep database configuration independent from optional Blob configuration.
7.6 RAG Reliability
- Preserve original source references throughout extraction, interpretation, chunking, and retrieval.
- Do not treat embeddings as authoritative requirement content.
- Keep original requirement text available for verification.
- Validate that retrieved chunks belong to the requested project and approved document versions.
- Record embedding model and processing versions.
- Support re-indexing when source content or processing configuration changes.
- Do not present unsupported AI-generated conclusions as verified facts.
7.7 Browser Storage Limitations
IndexedDB is browser-managed storage and may be cleared by the user, browser settings, or storage management policies.

The MVP shall not claim that browser storage provides the same durability, central access control, or backup guarantees as server-side persistence.

Production deployment must introduce suitable server-side persistence and access controls before handling documents that require guaranteed central storage.
8. Development Workflow, Genesis Governance, and Acceptance Gates
8.1 Specification-First Workflow
1. Inspect the current repository and existing implementation.
2. Read this specification and the relevant repository/agent instructions.
3. Record assumptions and architecture decisions.
4. Confirm the active authorised task and its requirement IDs.
5. Implement only the currently authorised development phase.
6. Record decisions, limitations, and implementation evidence.
7. Provide exact manual verification steps.
8. The product owner independently reviews the implementation and performs functional acceptance.
9. Record remaining issues and the next bounded task.
8.2 Genesis Governance
Genesis is the project workflow and engineering-governance system. It is not a runtime dependency of the ReleaseReady application.

When the Genesis CLI is available in the coding-agent environment, the coding agent shall:
- Verify CLI availability rather than assume it.
- Read .genesis/KICKOFF.md and applicable AGENTS.md instructions.
- Use the repository's installed Genesis instructions and commands to inspect status, brief, active workflow/task, specification, and plan state.
- Work only on an authorised task.
- Associate work with relevant requirement IDs.
- Record durable decisions and checkpoint/handover state using the installed Genesis workflow.
- Report when Genesis is unavailable or a required command cannot be run; it must not claim to have used Genesis when it has not.
The exact CLI command set shall follow the checked-in Genesis version and repository instructions. Do not invent commands or overwrite Genesis state.
8.3 Division of Responsibilities
- Muse/coding agent: Inspect and implement the authorised task; explain changes and provide implementation evidence and manual verification steps.
- Product owner: Approve scope and specification changes; decide architecture; provide credentials directly in the local environment; perform independent functional acceptance; approve commits/releases.
- Technical mentor/reviewer: Challenge assumptions, review architecture and implementation evidence, explain trade-offs, and help define independent acceptance tests.
The coding agent must not declare its own work independently accepted or treat its own test report as human approval. It may run focused implementation checks needed to avoid obviously broken changes, but the product owner performs the independent functional review and acceptance.
8.4 Additional Development Rules
- Do not rewrite existing working frontend functionality unnecessarily.
- Do not implement future phases as part of the current task.
- Do not introduce production infrastructure before it is required by the authorised phase.
- Keep implementation modular and maintainable.
- Explain significant architecture decisions and trade-offs.
- Do not commit or push changes unless explicitly authorised.
- Preserve existing requirements and decisions when updating this specification.
- Do not silently delete or renumber requirement IDs.
- A proposed requirement or architecture change must be reviewed by the product owner before becoming an approved specification change.
- Do not claim a database, API, or deployment integration is working based only on a local mock or an in-memory test.
9. Current Task Boundary and Next Milestones
9.1 Immediate Task — Complete Application-to-Neon Persistence Integration
The Neon project has been created. Migrations 0001–0004 have been applied to the actual Neon database, and the user has verified the presence of all eight expected tables.

The immediate implementation task is to connect the existing application flows to the existing server-side Neon repositories without breaking the current browser document workflow.

Scope:
1. Inspect the existing LocalStorage and IndexedDB repositories and the server-side Neon repositories.
2. Connect project creation and retrieval to Neon through server-side API/repository operations where authorised by the existing app architecture.
3. Persist document metadata and document-version records in Neon.
4. Persist extraction records and extraction units in Neon after successful browser extraction.
5. Retain original document binaries in IndexedDB for this milestone.
6. Keep Vercel Blob integration deferred; a missing Blob token must not block database-only operations.
7. Preserve PDF/DOCX extraction and existing project/change-request/UAT/release-readiness screens.
8. Avoid duplicate records during retries and preserve document version relationships.
9. Provide a clear list of changed files, data flow, assumptions, limitations, and exact manual verification steps.
Muse implements this task. The product owner independently verifies the flow by creating/reopening a project, uploading/extracting test documents, refreshing the application, and checking the resulting Neon records.
9.2 Next Task — Document Normalisation and Interpretation
After the Neon application-persistence integration is reviewed and accepted:
1. Create the common DocumentBlock representation.
2. Add deterministic preprocessing for heading, section, requirement-ID, and requirement-statement candidates.
3. Define and approve the runtime JSON schema for interpreted structure.
4. Implement the provider-independent LLM interface and mock adapter.
5. Configure Groq as the initial free-tier provider only after verifying free availability and terms.
6. Process synthetic URS/FS sections and validate returned evidence against source blocks.
7. Persist interpretation runs and proposed structure nodes as pending review.
No fine-tuning, embeddings, chunking, RAG, or Change Request impact analysis is part of this task.
9.3 Later Tasks
- Human review and approval UI.
- Structure-aware chunking and browser-compatible embeddings.
- Browser-based semantic and metadata-filtered retrieval.
- RAG context construction.
- Change Request impact analysis and suggested test cases.
- OCR for scanned/image-based PDF pages.
- Private cloud object storage and centralised file persistence.
- Advanced privacy, tenant isolation, and enterprise access controls.
- Evaluation of local open-weight models and possible LoRA/QLoRA fine-tuning only if benchmark results justify it.
Each milestone must be separately reviewed and authorised before implementation.
10. Architecture Decision Summary
10.1 Product Architecture Decision
Decision: Build ReleaseReady as a hybrid deterministic-and-AI document intelligence system with human approval and traceable evidence.

Reason: Deterministic code is more reliable for extraction, identifiers, source references, schema checks, and other pattern-based tasks. An LLM is useful for semantic interpretation and ambiguous relationships. Human review controls what becomes trusted project knowledge.
10.2 Storage Decision
Decision: Use Neon PostgreSQL for durable relational project, document, extraction, interpretation, and review records as the application persistence integration is completed. Keep original document binaries in IndexedDB during the current MVP stage. Keep chunks and embeddings in IndexedDB for the initial browser-based retrieval implementation. Defer Vercel Blob and external vector databases.

Reason: The Neon schema foundation is already provisioned and verified, but application integration must be completed and independently accepted. Keeping original binaries browser-local avoids expanding the current scope into cloud object storage before it is needed. Browser-based retrieval preserves the original MVP's no-external-vector-database goal.
10.3 LLM Decision
Decision: Use a provider-independent server-side LLM interface. Groq's free developer tier is the initial hosted-provider candidate, subject to current free-tier availability, model support, rate limits, and data-use terms. Use synthetic documents during development. Use a mock adapter when no free provider is available.

Reason: This allows the project to learn and validate document interpretation without purchasing subscriptions or tying the application to one provider. Future adapters may support OpenAI GPT, Gemini, Azure OpenAI, or other providers without changing the document-processing contract.
10.4 Human Approval Decision
Decision: AI-generated structure remains a proposal until a human approves it. Only approved structure is eligible to become trusted retrieval context.

Reason: The platform must not silently modify or invent approved requirements. Source traceability and review are core product safeguards.
10.5 Training Decision
Decision: Fine-tuning an open-weight model is not required for the MVP. Evaluate prompt-based interpretation and deterministic validation first. Consider LoRA/QLoRA only if a representative, human-verified benchmark demonstrates a material improvement is needed and a zero-cost training path is available and approved.

Reason: Fine-tuning adds dataset, compute, evaluation, and maintenance work. It should be driven by measured quality gaps, not assumed to be necessary.
10.6 Architecture Evolution
The core document-processing, interpretation, review, chunking, embedding, and retrieval services must remain independent of their storage and LLM providers so the MVP can evolve without unnecessarily rewriting the application.
11. Glossary
- URS: User Requirement Specification; describes what users or stakeholders require from the system.
- FS: Functional Specification; describes how the system's functionality is organised or expected to behave.
- CR: Change Request; a proposed change assessed against the approved project requirements and design.
- Extraction unit: Raw page/heading/paragraph/table/list content produced by a file-format-specific extractor.
- DocumentBlock: A normalised source block used by downstream deterministic and AI processing, retaining its provenance.
- Interpretation run: One attempt to infer structured document meaning from source blocks using a particular provider/model/prompt/schema version.
- Structure node: A proposed or approved Module, Submodule, Functionality, or Requirement stored with its parent-child relationship and source evidence.
- Approved knowledge: Structure and requirements that have passed human review and are eligible for retrieval.
- Chunk: A structure-aware segment of approved content prepared for retrieval.
- Embedding: A numerical representation of a chunk used for semantic similarity search.
- RAG: Retrieval-Augmented Generation; retrieving relevant approved source material and supplying it as evidence/context to an LLM.
- Genesis: Project workflow and engineering-governance tooling; it is not part of the ReleaseReady runtime.
12. Specification Change Control
1. This document is the product and architecture baseline for the next ReleaseReady development tasks, subject to explicit product-owner approval.
2. Existing requirement IDs FR-001 through FR-015 are retained from the original specification.
3. New requirements begin at FR-016. Requirement IDs must not be reused for unrelated requirements.
4. A requirement may be changed, split, merged, deferred, or retired only with an explicit change note explaining the reason and impact.
5. If implementation reality conflicts with a requirement, record the discrepancy; do not silently rewrite the requirement to match the code.
6. Changes to architecture, provider, storage, cost constraints, privacy posture, or phase boundaries require product-owner review.
7. The specification must distinguish current implementation evidence from planned capability and must not mark a feature complete solely because its database table or code scaffold exists.
13. Revision Notes for Version 0.3
This revision is based on the original 658-line product specification supplied by the product owner and the subsequent product and architecture decisions made during ReleaseReady development.
- Retains the original product vision and core end-to-end workflow.
- Retains the original Phase 1 requirements FR-001 through FR-015 and their acceptance intent.
- Carries forward the original extraction, chunking, embedding, review, RAG, and Change Request impact-analysis requirements; assigns explicit requirement IDs FR-016 through FR-091 to make them traceable.
- Adds Phase 1B and requirements FR-092 through FR-101 for the Neon application-persistence integration that is now the immediate implementation prerequisite.
- Updates the implementation status to reflect working PDF/DOCX extraction and the Neon schema migrations already applied and verified by the product owner, while clearly identifying application-to-Neon persistence as pending.
- Moves human review and approval before chunking and embedding. This follows the original core workflow, which requires the user to review and approve extracted hierarchy before the information is chunked and indexed. The original review and chunking requirements are retained; their phase order is corrected to match that dependency.
- Replaces the old statement that SQL/database infrastructure is wholly deferred with the current decision to use the already-provisioned Neon PostgreSQL foundation for structured application records, while retaining IndexedDB for original document binaries during the current MVP milestone.
- Keeps Vercel Blob and external vector databases deferred.
- Adds provider-independent LLM integration, a Groq free-tier initial candidate, mock-provider fallback, zero-paid-usage rules, source-evidence validation, and model/prompt/schema traceability.
- Adds baseline hosted-LLM security controls and identifies advanced privacy and tenant controls as post-MVP work.
- Adds Genesis governance and clarifies that coding-agent implementation reports do not replace independent product-owner acceptance.
This revision is a consolidated specification update, not a claim that all listed capabilities are implemented or accepted. Implementation status is stated separately in Section 3.1 and must be updated only when supported by evidence and product-owner review.