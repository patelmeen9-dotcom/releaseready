import { NextResponse } from "next/server";
import { getProject, upsertProject, type ProjectStatus } from "@/lib/server/projects";
import {
  listDocumentVersions,
  listProjectDocuments,
  recordDocumentVersion,
  syncProjectDocument,
  type DocumentType,
} from "@/lib/server/project-documents";

export const dynamic = "force-dynamic";

/**
 * Persist document metadata and its version row in Neon. Original
 * files stay in IndexedDB; only metadata is accepted here. POST is
 * idempotent at a given document version, so a failed-then-retried
 * sync cannot duplicate metadata or version history.
 */
const DOCUMENT_TYPES: DocumentType[] = ["URS", "FS"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  try {
    const documents = await listProjectDocuments(projectId);
    const versions = await Promise.all(documents.map((d) => listDocumentVersions(d.id)));
    return NextResponse.json({ documents, versions: versions.flat() });
  } catch {
    return NextResponse.json({ error: "Documents could not be loaded from the database." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!isRecord(body) || !isRecord(body.document)) {
    return NextResponse.json({ error: "A document metadata object is required." }, { status: 400 });
  }
  const doc = body.document;
  if (!DOCUMENT_TYPES.includes(doc.documentType as DocumentType)) {
    return NextResponse.json({ error: "Invalid document type." }, { status: 400 });
  }
  if (
    typeof doc.originalFilename !== "string" || !doc.originalFilename ||
    typeof doc.mimeType !== "string" || !doc.mimeType ||
    typeof doc.fileSizeBytes !== "number" || doc.fileSizeBytes < 0 ||
    typeof doc.documentVersion !== "number" || doc.documentVersion < 1
  ) {
    return NextResponse.json({ error: "Document metadata is incomplete." }, { status: 400 });
  }

  try {
    // The project row must exist before document rows can reference it.
    if (isRecord(body.project) && typeof body.project.name === "string" && body.project.name) {
      await upsertProject({
        id: projectId,
        name: body.project.name,
        description: typeof body.project.description === "string" ? body.project.description : "",
        owner: typeof body.project.owner === "string" ? body.project.owner : "",
        team: typeof body.project.team === "string" ? body.project.team : "",
        status: (body.project.status as ProjectStatus | undefined) ?? "Planning",
        color: typeof body.project.color === "string" ? body.project.color : "",
      });
    } else if (!(await getProject(projectId))) {
      return NextResponse.json(
        { error: "Sync the project before persisting its documents." },
        { status: 409 },
      );
    }

    const provider = typeof doc.storageProvider === "string" ? doc.storageProvider : "indexeddb";
    const document = await syncProjectDocument({
      projectId,
      documentType: doc.documentType as DocumentType,
      originalFilename: doc.originalFilename,
      storageKey: typeof doc.storageKey === "string" && doc.storageKey ? doc.storageKey : `${projectId}:${doc.documentType}`,
      storageProvider: provider,
      mimeType: doc.mimeType,
      fileSizeBytes: doc.fileSizeBytes,
      documentVersion: doc.documentVersion,
      status: doc.status === "PROCESSING" || doc.status === "FAILED" ? doc.status : "UPLOADED",
    });

    // Version rows need a per-version key. IndexedDB originals are one
    // record per (project, type), so derive a deterministic, retry-safe
    // reference instead of reusing the active document key.
    const versionStorageKey =
      provider === "indexeddb"
        ? `indexeddb://${projectId}/${doc.documentType}/v${doc.documentVersion}`
        : `${document.storageKey}@v${doc.documentVersion}`;
    const version = await recordDocumentVersion({ ...document, storageKey: versionStorageKey });

    return NextResponse.json({ document, version });
  } catch {
    return NextResponse.json({ error: "Document metadata could not be saved to the database." }, { status: 500 });
  }
}
