"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, FileSearch, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/format";
import {
  deleteProjectDocument,
  listProjectDocuments,
  saveProjectDocument,
  type DocumentType,
  type ProjectDocumentMetadata,
} from "@/lib/documents/project-documents";
import {
  deleteExtraction,
  listExtractions,
  type DocumentExtraction,
} from "@/lib/documents/extractions";
import { extractProjectDocument } from "@/lib/documents/extraction-service";
import { downloadExtractionTxt } from "@/lib/documents/txt-export";

const SLOTS: { type: DocumentType; label: string; hint: string }[] = [
  { type: "URS", label: "User Requirement Specification (URS)", hint: "The approved user requirements for this project." },
  { type: "FS", label: "Functional Specification (FS)", hint: "The functional specification for this project." },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function ExtractionPreview({ extraction }: { extraction: DocumentExtraction }) {
  return (
    <div className="mt-3 max-h-96 space-y-3 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-4">
      {extraction.units.map((unit, index) => {
        if (unit.kind === "page") {
          return (
            <div key={index}>
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Page {unit.page}
              </div>
              {unit.text ? (
                <p className="whitespace-pre-wrap text-xs leading-5 text-slate-800">{unit.text}</p>
              ) : (
                <p className="text-xs italic text-slate-500">
                  No extractable text on this page. It may be scanned; OCR is not supported in this phase.
                </p>
              )}
            </div>
          );
        }
        if (unit.kind === "heading") {
          return (
            <p key={index} className="text-xs font-bold text-slate-900">
              {unit.text}
            </p>
          );
        }
        if (unit.kind === "table") {
          return (
            <pre key={index} className="overflow-auto whitespace-pre text-xs leading-5 text-slate-800">
              {unit.text}
            </pre>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap text-xs leading-5 text-slate-800">
            {unit.text}
          </p>
        );
      })}
    </div>
  );
}

export function ProjectDocuments({ projectId }: { projectId: string }) {
  const [documents, setDocuments] = useState<Partial<Record<DocumentType, ProjectDocumentMetadata>>>({});
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<DocumentType | null>(null);
  const [errors, setErrors] = useState<Partial<Record<DocumentType, string>>>({});
  const [extractions, setExtractions] = useState<Partial<Record<DocumentType, DocumentExtraction>>>({});
  const [extracting, setExtracting] = useState<DocumentType | null>(null);
  const [extractionErrors, setExtractionErrors] = useState<Partial<Record<DocumentType, string>>>({});
  const [previewOpen, setPreviewOpen] = useState<Partial<Record<DocumentType, boolean>>>({});
  const inputs = useRef<Partial<Record<DocumentType, HTMLInputElement | null>>>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([listProjectDocuments(projectId), listExtractions(projectId)])
      .then(([docs, stored]) => {
        if (cancelled) return;
        setDocuments(Object.fromEntries(docs.map((d) => [d.documentType, d])));
        setExtractions(Object.fromEntries(stored.map((e) => [e.documentType, e])));
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Saved documents could not be loaded from browser storage.");
          setLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  async function handleFile(type: DocumentType, file: File) {
    setBusy(type);
    setErrors((prev) => ({ ...prev, [type]: undefined }));
    try {
      const saved = await saveProjectDocument(projectId, type, file);
      setDocuments((prev) => ({ ...prev, [type]: saved }));
      // A replaced document must not keep the previous version's extraction.
      await deleteExtraction(projectId, type).catch(() => undefined);
      setExtractions((prev) => ({ ...prev, [type]: undefined }));
      setPreviewOpen((prev) => ({ ...prev, [type]: false }));
    } catch (error) {
      // No false success: the previous document (if any) stays as-is and
      // the control remains available for retry (FR-009/FR-013).
      setErrors((prev) => ({
        ...prev,
        [type]: error instanceof Error ? error.message : "Upload failed. Please try again.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function handleRemove(type: DocumentType) {
    setBusy(type);
    setErrors((prev) => ({ ...prev, [type]: undefined }));
    try {
      await deleteProjectDocument(projectId, type);
      await deleteExtraction(projectId, type).catch(() => undefined);
      setDocuments((prev) => ({ ...prev, [type]: undefined }));
      setExtractions((prev) => ({ ...prev, [type]: undefined }));
      setPreviewOpen((prev) => ({ ...prev, [type]: false }));
    } catch {
      setErrors((prev) => ({ ...prev, [type]: "The document could not be removed. Please try again." }));
    } finally {
      setBusy(null);
    }
  }

  async function handleExtract(type: DocumentType) {
    setExtracting(type);
    setExtractionErrors((prev) => ({ ...prev, [type]: undefined }));
    try {
      const result = await extractProjectDocument(projectId, type);
      setExtractions((prev) => ({ ...prev, [type]: result }));
      if (result.status === "COMPLETED") setPreviewOpen((prev) => ({ ...prev, [type]: true }));
    } catch (error) {
      setExtractionErrors((prev) => ({
        ...prev,
        [type]: error instanceof Error ? error.message : "Extraction could not be started. Please try again.",
      }));
    } finally {
      setExtracting(null);
    }
  }

  function handleDownload(type: DocumentType) {
    const extraction = extractions[type];
    if (!extraction) return;
    try {
      downloadExtractionTxt(extraction);
    } catch (error) {
      setExtractionErrors((prev) => ({
        ...prev,
        [type]: error instanceof Error ? error.message : "The TXT download failed. Please try again.",
      }));
    }
  }

  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">Project documents</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          PDF or DOCX, up to 10 MB each. Files are stored in this browser (IndexedDB), so they stay
          available after refresh but are removed if browser site data is cleared.
        </p>
      </div>
      {loadError ? (
        <p className="px-5 py-4 text-xs font-medium text-rose-700">{loadError}</p>
      ) : !loaded ? (
        <p className="px-5 py-4 text-xs text-slate-500">Loading saved documents…</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {SLOTS.map(({ type, label, hint }) => {
            const doc = documents[type];
            const error = errors[type];
            const extraction = extractions[type];
            const extractionError = extractionErrors[type];
            const stale = Boolean(doc && extraction && extraction.documentVersion !== doc.documentVersion);
            const currentExtraction = stale ? undefined : extraction;
            const open = Boolean(previewOpen[type]);
            return (
              <div key={type} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">{type}</span>
                      <h3 className="truncate text-xs font-semibold text-slate-800">{label}</h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{hint}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      ref={(el) => {
                        inputs.current[type] = el;
                      }}
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      aria-label={`Upload ${type} document`}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void handleFile(type, file);
                      }}
                    />
                    <Button
                      size="sm"
                      variant={doc ? "secondary" : "default"}
                      disabled={busy === type}
                      onClick={() => inputs.current[type]?.click()}
                    >
                      <Upload size={14} /> {busy === type ? "Saving…" : doc ? "Replace" : "Upload"}
                    </Button>
                    {doc ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="border-rose-200 text-rose-700 hover:bg-rose-50"
                        disabled={busy === type}
                        onClick={() => void handleRemove(type)}
                      >
                        <Trash2 size={14} /> Remove
                      </Button>
                    ) : null}
                  </div>
                </div>
                {doc ? (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                      <FileText size={14} className="shrink-0 text-slate-400" />
                      <span className="truncate">{doc.originalFilename}</span>
                    </span>
                    <span>{formatFileSize(doc.fileSizeBytes)}</span>
                    <span>
                      Uploaded {formatDate(doc.uploadedAt)} · v{doc.documentVersion}
                    </span>
                    <StatusBadge tone="emerald">Uploaded</StatusBadge>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">No {type} document uploaded yet.</p>
                )}
                {doc ? (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700">Text extraction</span>
                      {extracting === type || currentExtraction?.status === "PROCESSING" ? (
                        <StatusBadge tone="amber">Processing</StatusBadge>
                      ) : currentExtraction?.status === "COMPLETED" ? (
                        <StatusBadge tone="emerald">Completed</StatusBadge>
                      ) : currentExtraction?.status === "FAILED" ? (
                        <StatusBadge tone="rose">Failed</StatusBadge>
                      ) : (
                        <StatusBadge tone="slate">Not extracted</StatusBadge>
                      )}
                      <span className="ml-auto flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={extracting === type || busy === type}
                          onClick={() => void handleExtract(type)}
                        >
                          <FileSearch size={14} />
                          {extracting === type
                            ? "Extracting…"
                            : currentExtraction?.status === "FAILED"
                              ? "Retry extraction"
                              : currentExtraction
                                ? "Re-extract"
                                : "Extract text"}
                        </Button>
                        {currentExtraction?.status === "COMPLETED" ? (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setPreviewOpen((prev) => ({ ...prev, [type]: !open }))}
                            >
                              {open ? "Hide extracted text" : "View extracted text"}
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => handleDownload(type)}>
                              <Download size={14} /> Download TXT
                            </Button>
                          </>
                        ) : null}
                      </span>
                    </div>
                    {stale ? (
                      <p className="mt-2 text-xs font-medium text-amber-700">
                        This document was replaced (now v{doc.documentVersion}). The previous extraction
                        belonged to v{extraction?.documentVersion} and is no longer shown — extract again
                        for the current version.
                      </p>
                    ) : null}
                    {currentExtraction?.status === "COMPLETED" ? (
                      <p className="mt-2 text-xs text-slate-500">
                        Extracted from {currentExtraction.originalFilename} · v
                        {currentExtraction.documentVersion}
                        {currentExtraction.extractedAt ? ` · ${formatDate(currentExtraction.extractedAt)}` : ""}
                        {currentExtraction.totalPages !== null
                          ? ` · ${currentExtraction.pagesWithText}/${currentExtraction.totalPages} pages with text`
                          : ` · ${currentExtraction.units.length} sections`}
                      </p>
                    ) : null}
                    {currentExtraction?.warnings.map((warning) => (
                      <p key={warning} className="mt-1 text-xs font-medium text-amber-700">
                        {warning}
                      </p>
                    ))}
                    {currentExtraction?.status === "FAILED" && currentExtraction.error ? (
                      <p className="mt-2 text-xs font-medium text-rose-700">{currentExtraction.error}</p>
                    ) : null}
                    {extractionError ? (
                      <p className="mt-2 text-xs font-medium text-rose-700">{extractionError}</p>
                    ) : null}
                    {open && currentExtraction?.status === "COMPLETED" ? (
                      <ExtractionPreview extraction={currentExtraction} />
                    ) : null}
                  </div>
                ) : null}
                {error ? <p className="mt-2 text-xs font-medium text-rose-700">{error}</p> : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
