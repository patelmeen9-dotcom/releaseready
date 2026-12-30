import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getServerEnv } from "./env";

/** Server-only Neon Postgres client (HTTP driver, safe on Vercel). */
let client: NeonQueryFunction<false, false> | null = null;

export function sql(): NeonQueryFunction<false, false> {
  if (!client) client = neon(getServerEnv().databaseUrl);
  return client;
}
