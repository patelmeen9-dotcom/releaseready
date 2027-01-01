/**
 * Server-only environment access. Import only from route handlers,
 * server actions, or scripts — never from client components.
 * Values are never logged or returned; errors name the missing
 * variable only.
 */
export interface ServerEnv {
  databaseUrl: string;
  blobReadWriteToken: string;
  uploadMaxFileSizeBytes: number;
}

/**
 * Database configuration is independent of Blob configuration:
 * Neon persistence must work when no Blob token is configured
 * (originals remain in IndexedDB for now). Throws naming only
 * DATABASE_URL; the value is never printed or returned.
 */
export function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "Missing required environment variable: DATABASE_URL. " +
        "Copy .env.example to .env.local and fill it in (see docs/persistence.md).",
    );
  }
  return databaseUrl;
}

const DEFAULT_MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MiB

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const missing: string[] = [];
  const databaseUrl = process.env.DATABASE_URL;
  const blobReadWriteToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!databaseUrl) missing.push("DATABASE_URL");
  if (!blobReadWriteToken) missing.push("BLOB_READ_WRITE_TOKEN");
  if (missing.length) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env.local and fill in the values (see docs/persistence.md).",
    );
  }
  const parsedMax = Number(process.env.UPLOAD_MAX_FILE_SIZE_BYTES);
  cached = {
    databaseUrl: databaseUrl as string,
    blobReadWriteToken: blobReadWriteToken as string,
    uploadMaxFileSizeBytes:
      Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : DEFAULT_MAX_FILE_SIZE_BYTES,
  };
  return cached;
}

/** Presence check for health reporting; returns variable names only. */
export function missingEnvVars(): string[] {
  const missing: string[] = [];
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
  if (!process.env.BLOB_READ_WRITE_TOKEN) missing.push("BLOB_READ_WRITE_TOKEN");
  return missing;
}
