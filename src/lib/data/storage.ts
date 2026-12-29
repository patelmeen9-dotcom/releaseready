import { createSeedData, SCHEMA_VERSION } from "./seed-data";
import type { StoreData } from "./types";

export const STORAGE_KEY = "release-ready:store";

export type StorageResult =
  | { ok: true; data: StoreData; seeded: boolean }
  | { ok: false; data: StoreData; error: string };

function isValidStore(value: unknown): value is StoreData {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.schemaVersion === "number" &&
    Array.isArray(v.projects) && Array.isArray(v.changeRequests) &&
    Array.isArray(v.impactAssessments) && Array.isArray(v.uatCases) &&
    Array.isArray(v.releases) && !!v.settings && typeof v.settings === "object"
  );
}

/** Migrate older schema versions forward. Returns null if unmigratable. */
export function migrateStore(value: unknown): StoreData | null {
  if (!isValidStore(value)) return null;
  if (value.schemaVersion === SCHEMA_VERSION) return value;
  if (value.schemaVersion < SCHEMA_VERSION) {
    // v1 is the first versioned schema; future migrations extend this branch.
    return { ...value, schemaVersion: SCHEMA_VERSION };
  }
  return null;
}

export function loadStore(): StorageResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const data = createSeedData();
      saveStore(data);
      return { ok: true, data, seeded: true };
    }
    const parsed: unknown = JSON.parse(raw);
    const migrated = migrateStore(parsed);
    if (!migrated) {
      const data = createSeedData();
      saveStore(data);
      return { ok: false, data, error: "Stored data was invalid and has been re-initialized with demo data." };
    }
    return { ok: true, data: migrated, seeded: false };
  } catch {
    try {
      const data = createSeedData();
      return { ok: false, data, error: "Browser storage is unavailable. Changes will not persist in this session." };
    } catch {
      return { ok: false, data: createSeedData(), error: "Storage unavailable." };
    }
  }
}

export function saveStore(data: StoreData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetStore(): StoreData {
  const data = createSeedData();
  saveStore(data);
  return data;
}

let counter = 0;
export function generateId(prefix: string): string {
  counter += 1;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${counter}${rand}`;
}

export function nextSequentialId(prefix: string, existing: string[]): string {
  const nums = existing
    .map((id) => {
      const m = id.match(new RegExp(`^${prefix}-(\\d+)$`));
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => n > 0);
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}-${next}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || generateId("project").toLowerCase();
}

export function uniqueSlug(base: string, existing: string[]): string {
  if (!existing.includes(base)) return base;
  let i = 2;
  while (existing.includes(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}
