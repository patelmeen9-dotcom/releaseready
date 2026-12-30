// Apply db/migrations/*.sql to Neon in filename order.
// Usage: node scripts/migrate.mjs   (reads DATABASE_URL from the
// environment or from .env.local; the value is never printed.)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (existsSync(".env.local")) {
    for (const line of readFileSync(".env.local", "utf8").split("\n")) {
      const match = line.match(/^DATABASE_URL=(.+)$/);
      if (match) return match[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in (see docs/persistence.md).",
  );
}

const query = neon(databaseUrl());
const files = readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort();
for (const file of files) {
  const withoutComments = readFileSync(`db/migrations/${file}`, "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  const statements = withoutComments.split(";").map((s) => s.trim()).filter(Boolean);
  for (const statement of statements) await query.query(statement);
  console.log(`applied ${file}`);
}
console.log("migrations complete");
