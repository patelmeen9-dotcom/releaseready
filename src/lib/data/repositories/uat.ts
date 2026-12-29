import { generateId, nowIso } from "../storage";
import type { ChecklistItem, StoreData, UatCase } from "../types";

export interface UatInput {
  changeRequestId: string; title: string; description: string; tester: string; dueDate: string; checklistLabels: string[];
}

function labelsToChecklist(id: string, labels: string[], existing?: ChecklistItem[]): ChecklistItem[] {
  return labels.filter((l) => l.trim()).map((label, i) => {
    const prev = existing?.find((c) => c.label === label.trim());
    return { id: prev?.id ?? `${id}-${i + 1}`, label: label.trim(), checked: prev?.checked ?? false };
  });
}

/** Status must agree with checklist: Passed requires every item checked. */
export function reconcileStatus(c: UatCase): UatCase {
  const total = c.checklist.length;
  const done = c.checklist.filter((i) => i.checked).length;
  if (c.status === "Passed" && (total === 0 || done < total)) return { ...c, status: done > 0 ? "In progress" : "Not run" };
  return c;
}

export function createUatCase(data: StoreData, input: UatInput): StoreData {
  const nums = data.uatCases.map((u) => { const m = u.id.match(/^UAT-(\d+)$/); return m ? parseInt(m[1], 10) : 0; });
  const id = `UAT-${String((nums.length ? Math.max(...nums) : 800) + 1).padStart(4, "0")}`;
  const now = nowIso();
  const item: UatCase = { id, changeRequestId: input.changeRequestId, title: input.title, description: input.description, tester: input.tester, status: "Not run", dueDate: input.dueDate, checklist: labelsToChecklist(id, input.checklistLabels), createdAt: now, updatedAt: now };
  return { ...data, uatCases: [item, ...data.uatCases] };
}

export function updateUatCase(data: StoreData, id: string, input: Partial<UatInput> & { status?: UatCase["status"] }): StoreData {
  return {
    ...data,
    uatCases: data.uatCases.map((u) => {
      if (u.id !== id) return u;
      const checklist = input.checklistLabels ? labelsToChecklist(id, input.checklistLabels, u.checklist) : u.checklist;
      return reconcileStatus({ ...u, ...input, checklist, updatedAt: nowIso() });
    }),
  };
}

export function setChecklistItem(data: StoreData, caseId: string, itemId: string, checked: boolean): StoreData {
  return {
    ...data,
    uatCases: data.uatCases.map((u) => {
      if (u.id !== caseId) return u;
      const checklist = u.checklist.map((i) => (i.id === itemId ? { ...i, checked } : i));
      const base: UatCase = { ...u, checklist, updatedAt: nowIso() };
      if (base.status === "Not run" && checked) base.status = "In progress";
      return reconcileStatus(base);
    }),
  };
}

export function setUatStatus(data: StoreData, caseId: string, status: UatCase["status"]): StoreData {
  return {
    ...data,
    uatCases: data.uatCases.map((u) => {
      if (u.id !== caseId) return u;
      if (status === "Passed") {
        const checklist = u.checklist.map((i) => ({ ...i, checked: true }));
        return { ...u, checklist, status, updatedAt: nowIso() };
      }
      if (status === "Not run") return { ...u, checklist: u.checklist.map((i) => ({ ...i, checked: false })), status, updatedAt: nowIso() };
      return { ...u, status, updatedAt: nowIso() };
    }),
  };
}

export function resetUatCase(data: StoreData, caseId: string): StoreData {
  return setUatStatus(data, caseId, "Not run");
}

export function deleteUatCase(data: StoreData, id: string): StoreData {
  return { ...data, uatCases: data.uatCases.filter((u) => u.id !== id) };
}

export { generateId };
