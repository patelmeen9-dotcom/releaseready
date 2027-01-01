import { NextResponse } from "next/server";
import { getProject } from "@/lib/server/projects";

export const dynamic = "force-dynamic";

/** Retrieve one persisted project from Neon by its slug id. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  try {
    const project = await getProject(projectId);
    if (!project) {
      return NextResponse.json({ error: "Project not found in the database." }, { status: 404 });
    }
    return NextResponse.json({ project });
  } catch {
    return NextResponse.json({ error: "Project could not be loaded from the database." }, { status: 500 });
  }
}
