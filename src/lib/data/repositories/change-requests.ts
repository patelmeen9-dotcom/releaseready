import { nextSequentialId, nowIso } from "../storage";
import type { ChangeRequest, StoreData } from "../types";

export interface ChangeRequestInput {
  projectId: string; title: string; description: string; justification: string; proposedChange: string;
  priority: ChangeRequest["priority"]; status: ChangeRequest["status"]; requester: string;
}

export function createChangeRequest(data: StoreData, input: ChangeRequestInput): StoreData {
  const now = nowIso();
  const id = nextSequentialId("CR", data.changeRequests.map((c) => c.id));
  // Sequential IDs must exceed the seeded 24xx range.
  const numeric = parseInt(id.replace("CR-", ""), 10);
  const finalId = numeric < 2422 ? `CR-${2422 + data.changeRequests.length}` : id;
  const cr: ChangeRequest = { id: finalId, ...input, createdAt: now, updatedAt: now };
  return { ...data, changeRequests: [cr, ...data.changeRequests] };
}

export function updateChangeRequest(data: StoreData, id: string, input: Partial<ChangeRequestInput>): StoreData {
  return { ...data, changeRequests: data.changeRequests.map((c) => (c.id === id ? { ...c, ...input, updatedAt: nowIso() } : c)) };
}

export function setChangeRequestStatus(data: StoreData, id: string, status: ChangeRequest["status"]): StoreData {
  return updateChangeRequest(data, id, { status });
}

/** Deleting a CR cascades to its impact assessments and UAT cases, and unlinks it from releases. */
export function deleteChangeRequest(data: StoreData, id: string): StoreData {
  return {
    ...data,
    changeRequests: data.changeRequests.filter((c) => c.id !== id),
    impactAssessments: data.impactAssessments.filter((a) => a.changeRequestId !== id),
    uatCases: data.uatCases.filter((u) => u.changeRequestId !== id),
    releases: data.releases.map((r) => ({ ...r, changeRequestIds: r.changeRequestIds.filter((cid) => cid !== id) })),
  };
}
