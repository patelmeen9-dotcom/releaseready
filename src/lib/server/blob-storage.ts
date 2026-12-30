import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import { getServerEnv } from "./env";

/**
 * Private Vercel Blob foundation. Objects are stored with
 * access: "private"; this module returns pathnames (storage keys)
 * only and never returns or exposes a blob URL. Downloads in a later
 * task must go through an authorised server route using get().
 */

const EXTENSION_BY_MIME: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

/**
 * Generated storage key; user-supplied filenames are never trusted
 * as paths (spec section 7).
 * Shape: projects/<projectId>/<URS|FS>/<uuid>.<ext>
 */
export function generateStorageKey(
  projectId: string,
  documentType: "URS" | "FS",
  mimeType: string,
): string {
  const ext = EXTENSION_BY_MIME[mimeType] ?? "bin";
  const safeProject = projectId.replace(/[^a-zA-Z0-9-_]/g, "-");
  return `projects/${safeProject}/${documentType}/${randomUUID()}.${ext}`;
}

/** Upload one original file to the private store. Returns the pathname. */
export async function putPrivateDocument(
  storageKey: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  const result = await put(storageKey, body, {
    access: "private",
    contentType,
    addRandomSuffix: false,
    token: getServerEnv().blobReadWriteToken,
  });
  // Deliberately discard result.url: private objects must not leak URLs.
  return result.pathname;
}

/** Best-effort removal; callers log/handle failure (orphan cleanup). */
export async function deletePrivateDocument(storageKey: string): Promise<void> {
  await del(storageKey, { token: getServerEnv().blobReadWriteToken });
}
