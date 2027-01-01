import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getDatabaseUrl } from "./env";

/**
 * Server-only Neon Postgres client (HTTP driver, safe on Vercel).
 * Depends only on DATABASE_URL, never on Blob configuration.
 */
let client: NeonQueryFunction<false, false> | null = null;

export function sql(): NeonQueryFunction<false, false> {
  if (!client) client = neon(getDatabaseUrl());
  return client;
}
