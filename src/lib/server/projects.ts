import { sql } from "./db";

/**
 * Data-access layer for projects (Neon Postgres). Mirrors the
 * LocalStorage Project shape so existing slug TEXT ids (for example
 * payments) are adopted unchanged when projects move server-side.
 * No product logic lives here; callers own validation and workflow.
 */
export type ProjectStatus = "Active" | "Planning" | "On hold";

export interface Project {
  id: string;
  name: string;
  description: string;
  owner: string;
  team: string;
  status: ProjectStatus;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  /** Existing slug id to adopt. Generated from the name when omitted. */
  id?: string;
  name: string;
  description?: string;
  owner?: string;
  team?: string;
  status?: ProjectStatus;
  color?: string;
}

interface Row {
  id: string;
  name: string;
  description: string;
  owner: string;
  team: string;
  status: ProjectStatus;
  color: string;
  created_at: string;
  updated_at: string;
}

function toProject(row: Row): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    owner: row.owner,
    team: row.team,
    status: row.status,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function slugify(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "project";
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const rows = (await sql()`
    INSERT INTO projects (id, name, description, owner, team, status, color)
    VALUES (${input.id ?? slugify(input.name)}, ${input.name}, ${input.description ?? ""},
      ${input.owner ?? ""}, ${input.team ?? ""}, ${input.status ?? "Planning"}, ${input.color ?? ""})
    RETURNING *
  `) as Row[];
  return toProject(rows[0]);
}

/**
 * Insert a project with a caller-known id, or refresh its mutable
 * fields when it already exists. This is the idempotent sync entry
 * point for projects created in the browser LocalStorage store:
 * retrying the same write never creates a duplicate.
 */
export async function upsertProject(input: CreateProjectInput & { id: string }): Promise<Project> {
  const rows = (await sql()`
    INSERT INTO projects (id, name, description, owner, team, status, color)
    VALUES (${input.id}, ${input.name}, ${input.description ?? ""}, ${input.owner ?? ""},
      ${input.team ?? ""}, ${input.status ?? "Planning"}, ${input.color ?? ""})
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      description = EXCLUDED.description,
      owner = EXCLUDED.owner,
      team = EXCLUDED.team,
      status = EXCLUDED.status,
      color = EXCLUDED.color,
      updated_at = now()
    RETURNING *
  `) as Row[];
  return toProject(rows[0]);
}

export async function getProject(id: string): Promise<Project | null> {
  const rows = (await sql()`SELECT * FROM projects WHERE id = ${id}`) as Row[];
  return rows.length ? toProject(rows[0]) : null;
}

export async function listProjects(): Promise<Project[]> {
  const rows = (await sql()`SELECT * FROM projects ORDER BY created_at DESC`) as Row[];
  return rows.map(toProject);
}

export async function updateProject(
  id: string,
  input: Partial<Omit<CreateProjectInput, "id">>,
): Promise<Project | null> {
  const current = await getProject(id);
  if (!current) return null;
  const rows = (await sql()`
    UPDATE projects SET
      name = ${input.name ?? current.name},
      description = ${input.description ?? current.description},
      owner = ${input.owner ?? current.owner},
      team = ${input.team ?? current.team},
      status = ${input.status ?? current.status},
      color = ${input.color ?? current.color},
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `) as Row[];
  return rows.length ? toProject(rows[0]) : null;
}

/** Cascades to documents, versions, extractions, runs, nodes, events. */
export async function deleteProject(id: string): Promise<boolean> {
  const rows = (await sql()`DELETE FROM projects WHERE id = ${id} RETURNING id`) as { id: string }[];
  return rows.length > 0;
}
