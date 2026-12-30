/**
 * Shared IndexedDB access for browser document storage (spec.md 4.2).
 * One database, one store per concern; repositories are the only
 * callers. DB v2 added the document-extractions store alongside the
 * Phase 1 project-documents store without disturbing existing data.
 */

export const DB_NAME = "release-ready-documents";
const DB_VERSION = 2;
export const DOCUMENTS_STORE = "project-documents";
export const EXTRACTIONS_STORE = "document-extractions";

export class DocumentStorageError extends Error {}

export function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOCUMENTS_STORE)) {
        const store = db.createObjectStore(DOCUMENTS_STORE, { keyPath: "id" });
        store.createIndex("by-project", "projectId", { unique: false });
      }
      if (!db.objectStoreNames.contains(EXTRACTIONS_STORE)) {
        const store = db.createObjectStore(EXTRACTIONS_STORE, { keyPath: "id" });
        store.createIndex("by-project", "projectId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new DocumentStorageError("Browser document storage could not be opened."));
  });
}

export function storageFailure(error: unknown): DocumentStorageError {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return new DocumentStorageError(
      "Browser storage is full, so the document was not saved. Free up space or remove a document, then try again.",
    );
  }
  if (error instanceof DocumentStorageError) return error;
  return new DocumentStorageError(
    "The document could not be saved to browser storage. Please try again.",
  );
}

/** Run one transaction and resolve only after it commits. */
export async function transact<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(storageFailure(tx.error));
      tx.onabort = () => reject(storageFailure(tx.error));
      let request: IDBRequest<T>;
      try {
        request = run(tx.objectStore(storeName));
      } catch (error) {
        reject(storageFailure(error));
        return;
      }
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () => reject(storageFailure(request.error));
    });
  } finally {
    db.close();
  }
}
