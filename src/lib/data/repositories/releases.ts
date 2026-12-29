import { generateId, nowIso } from "../storage";
import type { Release, StoreData } from "../types";

export interface ReleaseInput {
  projectId: string; version: string; plannedDate: string; changeRequestIds: string[]; notes: string; owner: string;
}

export function createRelease(data: StoreData, input: ReleaseInput): StoreData {
  const now = nowIso();
  const item: Release = { id: generateId("REL"), ...input, changeRequestIds: input.changeRequestIds.filter((id) => data.changeRequests.some((c) => c.id === id && c.projectId === input.projectId)), createdAt: now, updatedAt: now };
  return { ...data, releases: [item, ...data.releases] };
}

export function updateRelease(data: StoreData, id: string, input: Partial<ReleaseInput>): StoreData {
  return {
    ...data,
    releases: data.releases.map((r) => {
      if (r.id !== id) return r;
      const projectId = input.projectId ?? r.projectId;
      const ids = (input.changeRequestIds ?? r.changeRequestIds).filter((cid) => data.changeRequests.some((c) => c.id === cid && c.projectId === projectId));
      return { ...r, ...input, projectId, changeRequestIds: ids, updatedAt: nowIso() };
    }),
  };
}

export function deleteRelease(data: StoreData, id: string): StoreData {
  return { ...data, releases: data.releases.filter((r) => r.id !== id) };
}
