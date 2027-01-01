import { NextResponse } from "next/server";
import { createProject, listProjects, upsertProject, type ProjectStatus } from "@/lib/server/projects";

export const dynamic = "force-dynamic";

/**
 * Neon project persistence. POST is an idempotent sync: when the
 * caller supplies the project id (browser-created projects), the same
 * write can be retried safely and never creates a duplicate. All SQL
 * stays in the server repositories; credentials never leave the server.
 */
const STATUSES: ProjectStatus[] = ["Active", "Planning", "On hold"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET() {
  try {
    return NextResponse.json({ projects: await listProjects() });
  } catch {
    return NextResponse.json({ error: "Projects could not be loaded from the database." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "A project name is required." }, { status: 400 });
  }
  if (body.status !== undefined && !STATUSES.includes(body.status as ProjectStatus)) {
    return NextResponse.json({ error: "Invalid project status." }, { status: 400 });
  }
  const input = {
    name: body.name.trim(),
    description: typeof body.description === "string" ? body.description : "",
    owner: typeof body.owner === "string" ? body.owner : "",
    team: typeof body.team === "string" ? body.team : "",
    status: (body.status as ProjectStatus | undefined) ?? "Planning",
    color: typeof body.color === "string" ? body.color : "",
  };
  try {
    const project =
      typeof body.id === "string" && body.id
        ? await upsertProject({ id: body.id, ...input })
        : await createProject(input);
    return NextResponse.json({ project }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Project could not be saved to the database." }, { status: 500 });
  }
}
