import { generateId, nowIso } from "../storage";
import type { ImpactAssessment, StoreData } from "../types";

export interface ImpactInput {
  changeRequestId: string; owner: string; risk: ImpactAssessment["risk"]; status: ImpactAssessment["status"];
  modules: string[]; components: string[]; dependencies: string[]; summary: string;
}

export function createImpactAssessment(data: StoreData, input: ImpactInput): StoreData {
  const cr = data.changeRequests.find((c) => c.id === input.changeRequestId);
  if (!cr) return data;
  const now = nowIso();
  const nums = data.impactAssessments.map((a) => { const m = a.id.match(/^IA-(\d+)$/); return m ? parseInt(m[1], 10) : 0; });
  const id = `IA-${(nums.length ? Math.max(...nums) : 1000) + 1}`;
  const item: ImpactAssessment = { id: id.startsWith("IA-") ? id : generateId("IA"), ...input, projectId: cr.projectId, createdAt: now, updatedAt: now };
  return { ...data, impactAssessments: [item, ...data.impactAssessments] };
}

export function updateImpactAssessment(data: StoreData, id: string, input: Partial<ImpactInput>): StoreData {
  return {
    ...data,
    impactAssessments: data.impactAssessments.map((a) => {
      if (a.id !== id) return a;
      const crId = input.changeRequestId ?? a.changeRequestId;
      const cr = data.changeRequests.find((c) => c.id === crId);
      return { ...a, ...input, projectId: cr ? cr.projectId : a.projectId, updatedAt: nowIso() };
    }),
  };
}

export function deleteImpactAssessment(data: StoreData, id: string): StoreData {
  return { ...data, impactAssessments: data.impactAssessments.filter((a) => a.id !== id) };
}
