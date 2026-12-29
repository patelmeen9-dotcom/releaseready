import { nextSequentialId, nowIso, slugify, uniqueSlug } from "../storage";
import type { Project, StoreData } from "../types";

export interface ProjectInput { name: string; description: string; owner: string; team: string; status: Project["status"]; }

const COLORS = ["bg-indigo-100 text-indigo-800", "bg-sky-100 text-sky-800", "bg-violet-100 text-violet-800", "bg-amber-100 text-amber-900", "bg-emerald-100 text-emerald-800", "bg-rose-100 text-rose-800"];

export function createProject(data: StoreData, input: ProjectInput): StoreData {
  const now = nowIso();
  const id = uniqueSlug(slugify(input.name), data.projects.map((p) => p.id));
  const project: Project = { id, ...input, color: COLORS[data.projects.length % COLORS.length], createdAt: now, updatedAt: now };
  return { ...data, projects: [project, ...data.projects] };
}

export function updateProject(data: StoreData, id: string, input: ProjectInput): StoreData {
  return { ...data, projects: data.projects.map((p) => (p.id === id ? { ...p, ...input, updatedAt: nowIso() } : p)) };
}

/** Deleting a project cascades to its CRs, and transitively to impacts, UAT and releases for that project. */
export function deleteProject(data: StoreData, id: string): StoreData {
  const crIds = new Set(data.changeRequests.filter((c) => c.projectId === id).map((c) => c.id));
  return {
    ...data,
    projects: data.projects.filter((p) => p.id !== id),
    changeRequests: data.changeRequests.filter((c) => c.projectId !== id),
    impactAssessments: data.impactAssessments.filter((a) => a.projectId !== id && !crIds.has(a.changeRequestId)),
    uatCases: data.uatCases.filter((u) => !crIds.has(u.changeRequestId)),
    releases: data.releases.filter((r) => r.projectId !== id).map((r) => ({ ...r, changeRequestIds: r.changeRequestIds.filter((cid) => !crIds.has(cid)) })),
  };
}

export { nextSequentialId };
