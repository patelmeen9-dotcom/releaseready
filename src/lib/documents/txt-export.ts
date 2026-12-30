import type { DocumentExtraction } from "./extractions";

/**
 * TXT export built purely from the persisted extraction record.
 * Extraction is never re-run for an export.
 */
export function buildExtractionText(extraction: DocumentExtraction): string {
  const lines: string[] = [
    "--------------------------------------------------",
    "RELEASE READY — EXTRACTED DOCUMENT CONTENT",
    "--------------------------------------------------",
    "",
    `Original File: ${extraction.originalFilename}`,
    `Document Type: ${extraction.documentType}`,
    `Document Version: ${extraction.documentVersion}`,
    `Extraction Status: ${extraction.status}`,
  ];
  if (extraction.totalPages !== null) lines.push(`Total Pages: ${extraction.totalPages}`);
  if (extraction.extractedAt) lines.push(`Extracted At: ${extraction.extractedAt}`);
  if (extraction.warnings.length) {
    lines.push("", "Warnings:");
    for (const warning of extraction.warnings) lines.push(`- ${warning}`);
  }
  lines.push("");

  for (const unit of extraction.units) {
    if (unit.kind === "page") {
      lines.push(
        "==================================================",
        `PAGE ${unit.page ?? ""}`.trim(),
        "==================================================",
        "",
        unit.text || "(No extractable text on this page. OCR is not supported in this phase.)",
        "",
      );
    } else if (unit.kind === "heading") {
      lines.push("", unit.text, "");
    } else if (unit.kind === "table") {
      lines.push("[Table]", unit.text, "");
    } else {
      lines.push(unit.text, "");
    }
  }

  lines.push("==================================================", "END OF EXTRACTED CONTENT", "==================================================");
  return lines.join("\n");
}

export function downloadExtractionTxt(extraction: DocumentExtraction): void {
  try {
    const text = buildExtractionText(extraction);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${extraction.originalFilename.replace(/\.[^.]+$/, "")}_extracted_v${extraction.documentVersion}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch {
    throw new Error("The TXT download could not be created. Please try again.");
  }
}
