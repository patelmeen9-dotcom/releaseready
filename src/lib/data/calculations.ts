import type { ChangeRequest, Release, StoreData, UatCase } from "./types";

/**
 * Readiness calculation (explainable, documented):
 * - If a release has no associated CRs, readiness is 0.
 * - CR progress (40%): approved CRs / associated CRs * 100.
 * - UAT progress (40%): passed UAT cases / all UAT cases for associated CRs * 100
 *   (0 when there are no UAT cases — untested work is not ready).
 * - Blocker health (20%): 100 minus (blockers / max(1, associated CRs + UAT cases) * 100),
 *   where a blocker is a Failed/Blocked UAT case or a CR in "Changes requested".
 * Score is the weighted sum, rounded. Status: blockers > 0 or score < 60 => "At risk";
 * score >= 90 with no blockers => "Ready"; otherwise "On track".
 */
export interface ReadinessResult {
  score: number;
  status: "At risk" | "On track" | "Ready";
  uatPercent: number;
  crApprovedPercent: number;
  /** Total blockers = failedUat + blockedUat + changesRequestedCrs. Failed and Blocked stay distinct below. */
  blockers: number;
  failedUat: number;
  blockedUat: number;
  changesRequestedCrs: number;
  openCrCount: number;
  uatTotal: number;
  uatPassed: number;
}

export function uatForChangeRequests(data: StoreData, crIds: string[]): UatCase[] {
  const set = new Set(crIds);
  return data.uatCases.filter((u) => set.has(u.changeRequestId));
}

export interface BlockerBreakdown { total: number; failedUat: number; blockedUat: number; changesRequestedCrs: number; }

export function blockerBreakdown(data: StoreData, crIds: string[]): BlockerBreakdown {
  const crs = data.changeRequests.filter((c) => crIds.includes(c.id));
  const uat = uatForChangeRequests(data, crIds);
  const failedUat = uat.filter((u) => u.status === "Failed").length;
  const blockedUat = uat.filter((u) => u.status === "Blocked").length;
  const changesRequestedCrs = crs.filter((c) => c.status === "Changes requested").length;
  return { total: failedUat + blockedUat + changesRequestedCrs, failedUat, blockedUat, changesRequestedCrs };
}

export function countBlockers(data: StoreData, crIds: string[]): number {
  return blockerBreakdown(data, crIds).total;
}

export function calculateReadiness(data: StoreData, release: Release): ReadinessResult {
  const crIds = release.changeRequestIds;
  const crs = data.changeRequests.filter((c) => crIds.includes(c.id));
  const uat = uatForChangeRequests(data, crIds);
  const uatPassed = uat.filter((u) => u.status === "Passed").length;
  const breakdown = blockerBreakdown(data, crIds);
  const blockers = breakdown.total;
  const openCrCount = crs.filter((c) => c.status !== "Approved" && c.status !== "Rejected").length;
  if (crs.length === 0) return { score: 0, status: "At risk", uatPercent: 0, crApprovedPercent: 0, blockers, failedUat: breakdown.failedUat, blockedUat: breakdown.blockedUat, changesRequestedCrs: breakdown.changesRequestedCrs, openCrCount, uatTotal: uat.length, uatPassed };
  const crApprovedPercent = Math.round((crs.filter((c) => c.status === "Approved").length / crs.length) * 100);
  const uatPercent = uat.length ? Math.round((uatPassed / uat.length) * 100) : 0;
  const denominator = Math.max(1, crs.length + uat.length);
  const blockerHealth = Math.max(0, 100 - Math.round((blockers / denominator) * 100));
  const score = Math.round(crApprovedPercent * 0.4 + uatPercent * 0.4 + blockerHealth * 0.2);
  const status: ReadinessResult["status"] = blockers > 0 || score < 60 ? "At risk" : score >= 90 ? "Ready" : "On track";
  return { score, status, uatPercent, crApprovedPercent, blockers, failedUat: breakdown.failedUat, blockedUat: breakdown.blockedUat, changesRequestedCrs: breakdown.changesRequestedCrs, openCrCount, uatTotal: uat.length, uatPassed };
}

export function projectRequestCount(data: StoreData, projectId: string): number {
  return data.changeRequests.filter((c) => c.projectId === projectId).length;
}

export function changeRequestUatSummary(data: StoreData, crId: string): { total: number; passed: number; failed: number; blocked: number; label: string } {
  const cases = data.uatCases.filter((u) => u.changeRequestId === crId);
  const passed = cases.filter((u) => u.status === "Passed").length;
  const failed = cases.filter((u) => u.status === "Failed").length;
  const blocked = cases.filter((u) => u.status === "Blocked").length;
  const parts = [`${passed} of ${cases.length} test cases passed`];
  if (failed) parts.push(`${failed} failed`);
  if (blocked) parts.push(`${blocked} blocked`);
  const label = cases.length === 0 ? "No UAT cases yet" : parts.join(" · ");
  return { total: cases.length, passed, failed, blocked, label };
}

export function dashboardStats(data: StoreData) {
  const open = data.changeRequests.filter((c) => c.status !== "Approved" && c.status !== "Rejected");
  const atRisk = data.releases.filter((r) => calculateReadiness(data, r).status === "At risk").length;
  return {
    totalProjects: data.projects.length,
    openChangeRequests: open.length,
    inReview: data.changeRequests.filter((c) => c.status === "In review").length,
    pendingUat: data.uatCases.filter((u) => u.status === "Not run" || u.status === "In progress").length,
    failedUat: data.uatCases.filter((u) => u.status === "Failed").length,
    blockedUat: data.uatCases.filter((u) => u.status === "Blocked").length,
    releasesAtRisk: atRisk,
    totalChangeRequests: data.changeRequests.length,
  };
}

export function statusDistribution(data: StoreData): { label: string; count: number }[] {
  const order: ChangeRequest["status"][] = ["In review", "UAT in progress", "Impact assessment", "Approved", "Draft", "Changes requested", "Rejected"];
  return order.map((label) => ({ label, count: data.changeRequests.filter((c) => c.status === label).length })).filter((i) => i.count > 0);
}

export interface AppNotification { id: string; title: string; detail: string; tone: "rose" | "indigo" | "amber"; href: string; }

export function deriveNotifications(data: StoreData): AppNotification[] {
  const notes: AppNotification[] = [];
  for (const r of data.releases) {
    const readiness = calculateReadiness(data, r);
    if (readiness.status === "At risk") {
      const project = data.projects.find((p) => p.id === r.projectId);
      notes.push({ id: `release-${r.id}`, title: `Release ${r.version} needs attention`, detail: `${project?.name ?? "Release"} · ${readiness.blockers} blocker(s) · ${readiness.score}% ready`, tone: "rose", href: "/release-readiness" });
    }
  }
  for (const u of data.uatCases.filter((x) => x.status === "Blocked" || x.status === "Failed")) {
    notes.push({ id: `uat-${u.id}`, title: `UAT ${u.status.toLowerCase()}: ${u.id}`, detail: `${u.title} · ${u.changeRequestId}`, tone: u.status === "Failed" ? "rose" : "amber", href: `/uat/${u.id}` });
  }
  for (const a of data.impactAssessments.filter((x) => x.status === "Needs review")) {
    notes.push({ id: `impact-${a.id}`, title: "Impact assessment needs review", detail: `${a.changeRequestId} · ${a.id}`, tone: "indigo", href: "/impact-analysis" });
  }
  return notes.slice(0, 8);
}

export function releaseHealth(data: StoreData): { percentOnTrack: number; label: string } {
  if (!data.releases.length) return { percentOnTrack: 0, label: "No releases" };
  const onTrack = data.releases.filter((r) => calculateReadiness(data, r).status !== "At risk").length;
  const pct = Math.round((onTrack / data.releases.length) * 100);
  return { percentOnTrack: pct, label: pct >= 75 ? "Stable" : pct >= 40 ? "At risk" : "Critical" };
}
