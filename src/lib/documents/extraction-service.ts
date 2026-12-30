import {
  extractionKey,
  saveExtraction,
  type DocumentExtraction,
  type ExtractionUnit,
} from "./extractions";
import {
  getProjectDocumentFile,
  listProjectDocuments,
  type DocumentType,
  type ProjectDocumentMetadata,
} from "./project-documents";

/**
 * Phase 2 extraction service (browser-only). Reads the original from
 * IndexedDB, extracts text with pdfjs-dist (PDF, page by page) or
 * mammoth (DOCX, semantic structure), and persists the result via the
 * extractions repository. The original document is never modified.
 * No OCR: pages without selectable text are reported as warnings, and
 * a document with no usable text at all fails rather than "succeeding".
 */
export class ExtractionError extends Error {}

interface ExtractedContent {
  units: ExtractionUnit[];
  warnings: string[];
  totalPages: number | null;
  pagesWithText: number | null;
}

function diagnostics(payload: Record<string, unknown>): void {
  if (process.env.NODE_ENV !== "production") {
    console.info("[ReleaseReady extraction]", payload);
  }
}

async function extractPdf(blob: Blob): Promise<ExtractedContent> {
  // Load PDF.js as a native ES module from public/, bypassing webpack:
  // webpack re-bundling of pdfjs-dist's pre-bundled ESM throws
  // "Object.defineProperty called on non-object" at import time in the
  // Next.js client bundle. The files in public/pdfjs are copies of the
  // installed pdfjs-dist build (same version); keep them in sync on upgrade.
  const pdfjsModuleUrl: string = "/pdfjs/pdf.min.mjs";
  const pdfjs = (await import(
    /* webpackIgnore: true */ pdfjsModuleUrl
  )) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";

  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  } catch (error) {
    const name = (error as { name?: string })?.name;
    if (name === "PasswordException") {
      throw new ExtractionError(
        "This PDF is password-protected and cannot be read. Upload an unprotected copy to extract it.",
      );
    }
    if (name === "InvalidPDFException") {
      throw new ExtractionError("This file could not be read as a PDF. It may be empty or corrupted.");
    }
    throw new ExtractionError("This PDF could not be opened. It may be empty or corrupted.");
  }

  const units: ExtractionUnit[] = [];
  const warnings: string[] = [];
  let pagesWithText = 0;
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        text += item.str;
        text += item.hasEOL ? "\n" : " ";
      }
      text = text.replace(/[ \t]+\n/g, "\n").trim();
      if (text) {
        pagesWithText += 1;
      } else {
        warnings.push(
          `Page ${pageNumber} has no extractable text. It may be a scanned image; OCR is not supported in this phase.`,
        );
      }
      // Every page gets a unit, including empty ones: no silent omission.
      units.push({ kind: "page", label: `Page ${pageNumber}`, page: pageNumber, text });
    }
  } finally {
    await pdf.destroy();
  }

  if (!pagesWithText) {
    throw new ExtractionError(
      "No extractable text was found in this PDF. If it is a scanned document, OCR is not supported in this phase.",
    );
  }
  return { units, warnings, totalPages: pdf.numPages, pagesWithText };
}

async function extractDocx(blob: Blob): Promise<ExtractedContent> {
  const mammoth = await import("mammoth");
  let html: string;
  let messages: { type: string; message: string }[];
  try {
    const result = await mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
    html = result.value;
    messages = result.messages;
  } catch {
    throw new ExtractionError("This file could not be read as a DOCX. It may be empty or corrupted.");
  }

  const warnings = messages
    .filter((m) => m.type === "warning")
    .map((m) => `DOCX conversion warning: ${m.message}`);

  const doc = new DOMParser().parseFromString(html, "text/html");
  const units: ExtractionUnit[] = [];
  const walk = (parent: Element) => {
    for (const element of Array.from(parent.children)) {
      const tag = element.tagName.toLowerCase();
      const text = (element.textContent ?? "").trim();
      if (/^h[1-6]$/.test(tag)) {
        if (text) units.push({ kind: "heading", label: `Heading ${tag.slice(1)}`, level: Number(tag.slice(1)), text });
      } else if (tag === "table") {
        const rows = Array.from(element.querySelectorAll("tr")).map((row) =>
          Array.from(row.querySelectorAll("th,td")).map((cell) => (cell.textContent ?? "").trim()).join(" | "),
        );
        if (rows.length) units.push({ kind: "table", label: "Table", text: rows.join("\n") });
      } else if (tag === "ul" || tag === "ol") {
        const items = Array.from(element.querySelectorAll("li")).map((li) => (li.textContent ?? "").trim()).filter(Boolean);
        if (items.length) units.push({ kind: "paragraph", label: "List", text: items.join("\n") });
      } else if (tag === "p") {
        if (text) units.push({ kind: "paragraph", label: "Paragraph", text });
      } else {
        walk(element);
      }
    }
  };
  walk(doc.body);

  if (!units.some((unit) => unit.text.trim())) {
    throw new ExtractionError("No readable text was found in this DOCX. The document may be empty.");
  }
  return { units, warnings, totalPages: null, pagesWithText: null };
}

function baseRecord(
  document: ProjectDocumentMetadata,
  status: DocumentExtraction["status"],
): DocumentExtraction {
  return {
    id: extractionKey(document.projectId, document.documentType),
    projectId: document.projectId,
    documentId: document.documentId,
    documentType: document.documentType,
    documentVersion: document.documentVersion,
    originalFilename: document.originalFilename,
    mimeType: document.mimeType,
    status,
    units: [],
    warnings: [],
    error: null,
    totalPages: null,
    pagesWithText: null,
    durationMs: null,
    extractedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Extract one uploaded document and persist the outcome (including
 * failures, so retry state survives refresh). Resolves with the final
 * record; throws only when there is nothing to extract or the result
 * itself could not be persisted.
 */
export async function extractProjectDocument(
  projectId: string,
  documentType: DocumentType,
): Promise<DocumentExtraction> {
  const documents = await listProjectDocuments(projectId);
  const document = documents.find((d) => d.documentType === documentType);
  if (!document) {
    throw new ExtractionError(`No ${documentType} document has been uploaded yet.`);
  }

  await saveExtraction(baseRecord(document, "PROCESSING"));
  const startedAt = performance.now();

  let final: DocumentExtraction;
  try {
    const file = await getProjectDocumentFile(projectId, documentType);
    if (!file) throw new ExtractionError("The uploaded file could not be found in browser storage.");
    const isPdf =
      document.mimeType === "application/pdf" ||
      document.originalFilename.toLowerCase().endsWith(".pdf");
    const content = isPdf ? await extractPdf(file) : await extractDocx(file);
    final = {
      ...baseRecord(document, "COMPLETED"),
      units: content.units,
      warnings: content.warnings,
      totalPages: content.totalPages,
      pagesWithText: content.pagesWithText,
      durationMs: Math.round(performance.now() - startedAt),
      extractedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[ReleaseReady extraction] Full error:", {
        filename: document.originalFilename,
        documentType,
        error,
        name: error instanceof Error ? error.name : typeof error,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    }

    final = {
      ...baseRecord(document, "FAILED"),
      error:
        error instanceof ExtractionError
          ? error.message
          : "Extraction failed unexpectedly. The original document is unchanged; please retry.",
      durationMs: Math.round(performance.now() - startedAt),
    };
  }

  const saved = await saveExtraction(final);
  diagnostics({
    filename: document.originalFilename,
    documentType,
    documentVersion: document.documentVersion,
    status: saved.status,
    units: saved.units.length,
    totalPages: saved.totalPages,
    pagesWithText: saved.pagesWithText,
    warnings: saved.warnings,
    error: saved.error,
    durationMs: saved.durationMs,
  });
  return saved;
}
