import { NextResponse } from "next/server";
import { list } from "@vercel/blob";
import { sql } from "@/lib/server/db";
import { getServerEnv, missingEnvVars } from "@/lib/server/env";

export const dynamic = "force-dynamic";

/**
 * Connectivity check for the Phase 1 persistence foundation.
 * Reports status names only — never connection strings, tokens,
 * blob URLs, or error messages that could carry them.
 * GET /api/health/persistence -> 200 when both providers respond,
 * 503 otherwise (including "not_configured" when env vars are absent).
 */
export async function GET() {
  const missing = missingEnvVars();
  let database: "ok" | "error" | "not_configured" = "not_configured";
  let blob: "ok" | "error" | "not_configured" = "not_configured";

  if (!missing.includes("DATABASE_URL")) {
    try {
      await sql()`SELECT 1`;
      database = "ok";
    } catch {
      database = "error";
    }
  }
  if (!missing.includes("BLOB_READ_WRITE_TOKEN")) {
    try {
      // A one-item private listing proves the token reaches the store
      // without downloading or exposing any object.
      await list({ limit: 1, token: getServerEnv().blobReadWriteToken });
      blob = "ok";
    } catch {
      blob = "error";
    }
  }

  const ok = database === "ok" && blob === "ok";
  return NextResponse.json(
    { ok, database, blob, ...(missing.length ? { missing } : {}) },
    { status: ok ? 200 : 503 },
  );
}
