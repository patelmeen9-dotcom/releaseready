# ReleaseReady --- Product Specification

**Status:** Draft for implementation\
**Repository:** https://github.com/patelmeen9-dotcom/ReleaseReady\
**Current implementation phase:** Phase 1 --- URS and FS document upload
and persistent storage

## 1. Product vision

ReleaseReady is a requirements intelligence and change impact analysis
platform. It helps teams understand how a Change Request (CR) affects
approved requirements, modules, functionalities, dependencies, and test
coverage.

The system must produce traceable, evidence-backed findings.
AI-generated conclusions must remain reviewable by a human and must not
silently alter approved requirements.

## 2. Core user workflow

1.  A user creates or opens a project.
2.  The user uploads the project's User Requirement Specification (URS)
    and Functional Specification (FS).
3.  ReleaseReady securely stores the original documents and their
    metadata.
4.  The system extracts the document structure and identifies modules,
    functionalities, and requirements.
5.  The user reviews and approves the extracted module/functionality
    hierarchy.
6.  ReleaseReady chunks the content and generates embeddings.
7.  A user submits a Change Request.
8.  ReleaseReady retrieves relevant requirements and produces an
    evidence-backed impact assessment and suggested test cases.
9.  A human reviews and accepts, rejects, or requests further
    investigation.

## 3. Scope and delivery phases

### Phase 1 --- Upload and persist documents (CURRENT SCOPE)

**Objective:** Allow a user to upload URS and FS documents to a project
and verify that the original files and metadata persist after refresh.

Functional requirements:

-   FR-001: A project detail page shall display separate upload controls
    for a URS and an FS.
-   FR-002: The MVP shall support PDF and DOCX files.
-   FR-003: A project shall have one active URS and one active FS at a
    time.
-   FR-004: A user shall be able to replace either document
    independently without changing the other document.
-   FR-005: The system shall validate file extension, MIME type, and
    configured maximum file size on the server.
-   FR-006: The system shall store original files in persistent object
    storage, not in the application server's ephemeral filesystem or
    database rows.
-   FR-007: The system shall store document metadata in a persistent
    relational database.
-   FR-008: The UI shall display document type, filename, file size,
    upload timestamp, and upload status.
-   FR-009: The UI shall support retry after a failed upload and removal
    of an uploaded document.
-   FR-010: The system shall retrieve document metadata after a page
    refresh and when the user reopens the project.
-   FR-011: Upload and replacement operations shall not break existing
    project, change-request, UAT, or release-readiness screens.
-   FR-012: The system shall not report an upload as successful until
    object storage and metadata persistence have both succeeded. Handle
    partial failures and clean up orphaned objects where possible.

Phase 1 non-goals:

-   No text extraction or OCR.
-   No LLM calls.
-   No module/functionality/requirement extraction.
-   No chunking or embeddings.
-   No vector search or RAG.
-   No approval workflow.
-   No URL ingestion or website crawling.
-   No redesign of unrelated frontend pages.

Acceptance criteria:

1.  A valid PDF or DOCX can be uploaded as URS or FS for an existing
    project.
2.  The original file is present in persistent object storage.
3.  The corresponding metadata is present in the relational database.
4.  The document remains visible after browser refresh and project
    re-entry.
5.  Replacing URS does not replace or delete FS, and vice versa.
6.  Invalid file types, oversized files, and unknown project IDs are
    rejected with useful errors.
7.  A failed upload does not leave the UI showing a false success state.
8.  Existing application build and lint checks pass.
9.  Manual verification instructions and deployment prerequisites are
    documented.

### Phase 2 --- Document extraction and hierarchy

**Objective:** Extract meaningful, source-grounded structure from URS
and FS documents.

-   Extract text, headings, section hierarchy, tables, and page
    references.
-   Use OCR only for scanned/image-based pages where normal text
    extraction is insufficient.
-   Process URS and FS independently while retaining document type and
    version.
-   Identify the hierarchy: Module → Functionality → Requirement.
-   Preserve original requirement IDs and original wording wherever
    present.
-   Do not invent IDs, modules, functionalities, or requirement
    statements.
-   Retain source document, version, section, and page references for
    every extracted item.
-   Use structured JSON output with schema validation.
-   Record extraction status, warnings, and failures; allow retry.
-   Flag uncertain or ambiguous classifications for human review.

### Phase 3 --- Chunking and embeddings

**Objective:** Make extracted content retrievable without losing
document context.

-   Use structure-aware semantic chunking rather than arbitrary
    fixed-size splitting alone.
-   Create requirement-level chunks and contextual section/table chunks
    where useful.
-   Preserve metadata: project ID, document ID/type/version, module,
    functionality, requirement ID, section, page, and source text.
-   Keep structured requirement records separate from vector records.
-   Generate embeddings using a configurable embedding provider/model.
-   Store embedding model name, dimensions, and processing version with
    indexed records.
-   Make indexing idempotent so retries do not create duplicate vectors.
-   Support re-indexing when the source document or extraction/chunking
    configuration changes.

### Phase 4 --- Review and approval of extracted hierarchy

**Objective:** Ensure users control the project structure before it
becomes trusted retrieval context.

-   Present extracted modules and their functionalities in a navigable
    hierarchy.
-   Allow users to review, rename, correct, add, remove, and reorganise
    extracted items.
-   Support bulk approval at module level; approving a module approves
    its assigned functionalities.
-   Support rejection and transfer/reassignment of functionalities where
    appropriate.
-   Keep unreviewed, approved, rejected, and changed states explicit.
-   Preserve the original extraction and an audit trail of user changes.
-   Do not treat unapproved hierarchy as approved project truth.
-   Keep approval separate from document upload and extraction status.

### Phase 5 --- Change Request impact analysis (later scope)

-   Accept and structure a Change Request.
-   Retrieve relevant requirements using semantic, keyword, and
    metadata-filtered search.
-   Analyse related modules, functionalities, dependencies, and existing
    test coverage.
-   Classify findings as directly supported, inferred/potential, or
    insufficient evidence.
-   Cite source document, version, section/page, requirement ID, and
    supporting text.
-   Apply deterministic checks to ensure cited IDs and source references
    exist.
-   Suggest test cases linked to affected requirements.
-   Require human review before an impact assessment is treated as
    approved.

## 4. Architecture principles

-   Preserve the existing Next.js App Router frontend; extend it rather
    than rewriting it.
-   Keep upload, extraction, chunking, embedding, approval, and impact
    analysis as separate modules/services.
-   Use server-side validation and authorization for all file
    operations.
-   Keep secrets and storage credentials out of browser code.
-   Store original files in persistent object storage.
-   Store project/document metadata and structured requirements in a
    relational database.
-   Keep embeddings logically separate from authoritative structured
    requirements.
-   Use environment variables for provider configuration.
-   Make processing jobs idempotent and track their status.
-   Never claim an operation succeeded unless persistence and
    verification succeeded.

## 5. Initial infrastructure decision

**Recommended MVP default:** - Database: Neon Postgres. - File storage:
Vercel Blob in private mode. - Frontend/API: Existing Next.js
application deployed on Vercel.

Rationale: - Neon provides managed Postgres, a free plan, and pgvector
support on all plans. - Vercel Blob provides persistent object storage
and private file access, with a free Hobby allowance subject to current
usage limits. - This combination avoids operating a separate database
server and keeps the first upload milestone small.

A MySQL-compatible alternative is TiDB Cloud Starter, which advertises a
free allowance and MySQL protocol compatibility. It is an alternative,
not a requirement. Do not introduce a database migration or
multi-database design merely to preserve MySQL compatibility.

Before implementation, verify current account eligibility, regional
availability, free-tier limits, connection settings, and deployment
environment variables. Keep database access behind a small data-access
layer so the provider can be changed without rewriting product logic.

## 6. Data entities (conceptual)

### Project

-   id
-   name
-   description
-   owner/team fields already supported by the application
-   created_at
-   updated_at

### ProjectDocument

-   id
-   project_id
-   document_type (`URS` or `FS`)
-   original_filename
-   storage_key / blob pathname
-   storage_provider
-   mime_type
-   file_size_bytes
-   document_version (optional)
-   status (`UPLOADED`, `PROCESSING`, `FAILED`)
-   uploaded_at
-   updated_at

Future entities (not to be implemented in Phase 1): - Module -
Functionality - Requirement - DocumentSection - DocumentChunk -
Embedding - Approval / ApprovalEvent - ChangeRequestImpact -
SuggestedTestCase

## 7. Security and reliability

-   Use private object storage for URS/FS because project documents may
    contain confidential information.
-   Do not expose direct public blob URLs.
-   Authorize access to the project before upload, listing, download,
    replacement, or deletion.
-   Use generated storage keys; do not trust user-supplied filenames as
    storage paths.
-   Validate content server-side; extension checks alone are
    insufficient.
-   Set a documented maximum file size and enforce it on both client and
    server.
-   Avoid logging document contents, secrets, or signed access tokens.
-   Use safe replacement semantics: upload the new object and persist
    its metadata before retiring the previous object.
-   Handle orphaned objects and metadata failures explicitly.
-   Do not use local filesystem storage for production persistence on
    Vercel.

## 8. Development workflow and gates

Use a specification-first workflow: 1. Inspect the current repository
and existing implementation. 2. Record assumptions and decisions. 3.
Implement only the active phase. 4. Run build, lint, and focused manual
tests. 5. Verify the result against the phase acceptance criteria. 6.
Record evidence, remaining issues, and the next bounded task.

For the current task, the coding agent must implement Phase 1 only.
Later phases must not be pulled into the upload task.

## 9. Current task boundary

**The only authorised implementation scope at the start is Phase 1:
URS/FS upload and persistent storage.**

Do not implement extraction, OCR, hierarchy generation, chunking,
embeddings, vector search, RAG, or approval until Phase 1 has been
manually verified and separately authorised.
