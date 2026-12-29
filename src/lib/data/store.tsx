"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { loadStore, resetStore, saveStore } from "./storage";
import type { StoreData } from "./types";
import * as projectRepo from "./repositories/projects";
import * as crRepo from "./repositories/change-requests";
import * as impactRepo from "./repositories/impact-assessments";
import * as uatRepo from "./repositories/uat";
import * as releaseRepo from "./repositories/releases";
import * as settingsRepo from "./repositories/settings";

interface DataContextValue {
  ready: boolean;
  storageError: string | null;
  saveError: boolean;
  data: StoreData | null;
  createProject: (input: projectRepo.ProjectInput) => void;
  updateProject: (id: string, input: projectRepo.ProjectInput) => void;
  deleteProject: (id: string) => void;
  createChangeRequest: (input: crRepo.ChangeRequestInput) => string | null;
  updateChangeRequest: (id: string, input: Partial<crRepo.ChangeRequestInput>) => void;
  setChangeRequestStatus: (id: string, status: StoreData["changeRequests"][number]["status"]) => void;
  deleteChangeRequest: (id: string) => void;
  createImpact: (input: impactRepo.ImpactInput) => void;
  updateImpact: (id: string, input: Partial<impactRepo.ImpactInput>) => void;
  deleteImpact: (id: string) => void;
  createUat: (input: uatRepo.UatInput) => void;
  updateUat: (id: string, input: Partial<uatRepo.UatInput> & { status?: StoreData["uatCases"][number]["status"] }) => void;
  setChecklistItem: (caseId: string, itemId: string, checked: boolean) => void;
  setUatStatus: (caseId: string, status: StoreData["uatCases"][number]["status"]) => void;
  resetUat: (caseId: string) => void;
  deleteUat: (id: string) => void;
  createRelease: (input: releaseRepo.ReleaseInput) => void;
  updateRelease: (id: string, input: Partial<releaseRepo.ReleaseInput>) => void;
  deleteRelease: (id: string) => void;
  updateSettings: (patch: Partial<StoreData["settings"]>) => void;
  markNotificationsRead: (ids: string[]) => void;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    const result = loadStore();
    setData(result.data);
    if (!result.ok) setStorageError(result.error);
    initialized.current = true;
  }, []);

  useEffect(() => {
    if (!initialized.current || !data) return;
    const ok = saveStore(data);
    setSaveError(!ok);
  }, [data]);

  const mutate = useCallback((fn: (d: StoreData) => StoreData) => {
    setData((current) => (current ? fn(current) : current));
  }, []);

  const value: DataContextValue = {
    ready: data !== null,
    storageError,
    saveError,
    data,
    createProject: (input) => mutate((d) => projectRepo.createProject(d, input)),
    updateProject: (id, input) => mutate((d) => projectRepo.updateProject(d, id, input)),
    deleteProject: (id) => mutate((d) => projectRepo.deleteProject(d, id)),
    createChangeRequest: (input) => {
      let createdId: string | null = null;
      setData((current) => {
        if (!current) return current;
        const next = crRepo.createChangeRequest(current, input);
        createdId = next.changeRequests[0]?.id ?? null;
        return next;
      });
      return createdId;
    },
    updateChangeRequest: (id, input) => mutate((d) => crRepo.updateChangeRequest(d, id, input)),
    setChangeRequestStatus: (id, status) => mutate((d) => crRepo.setChangeRequestStatus(d, id, status)),
    deleteChangeRequest: (id) => mutate((d) => crRepo.deleteChangeRequest(d, id)),
    createImpact: (input) => mutate((d) => impactRepo.createImpactAssessment(d, input)),
    updateImpact: (id, input) => mutate((d) => impactRepo.updateImpactAssessment(d, id, input)),
    deleteImpact: (id) => mutate((d) => impactRepo.deleteImpactAssessment(d, id)),
    createUat: (input) => mutate((d) => uatRepo.createUatCase(d, input)),
    updateUat: (id, input) => mutate((d) => uatRepo.updateUatCase(d, id, input)),
    setChecklistItem: (caseId, itemId, checked) => mutate((d) => uatRepo.setChecklistItem(d, caseId, itemId, checked)),
    setUatStatus: (caseId, status) => mutate((d) => uatRepo.setUatStatus(d, caseId, status)),
    resetUat: (caseId) => mutate((d) => uatRepo.resetUatCase(d, caseId)),
    deleteUat: (id) => mutate((d) => uatRepo.deleteUatCase(d, id)),
    createRelease: (input) => mutate((d) => releaseRepo.createRelease(d, input)),
    updateRelease: (id, input) => mutate((d) => releaseRepo.updateRelease(d, id, input)),
    deleteRelease: (id) => mutate((d) => releaseRepo.deleteRelease(d, id)),
    updateSettings: (patch) => mutate((d) => settingsRepo.updateSettings(d, patch)),
    markNotificationsRead: (ids) => mutate((d) => settingsRepo.markNotificationsRead(d, ids)),
    resetDemoData: () => { setData(resetStore()); setStorageError(null); },
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
