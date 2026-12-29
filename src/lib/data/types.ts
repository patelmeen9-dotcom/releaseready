export type ProjectStatus = "Active" | "Planning" | "On hold";
export type ChangeRequestStatus = "Draft" | "In review" | "Impact assessment" | "UAT in progress" | "Approved" | "Rejected" | "Changes requested";
export type Priority = "Critical" | "High" | "Medium" | "Low";
export type RiskLevel = "High" | "Medium" | "Low";
export type ImpactStatus = "In progress" | "Needs review" | "Complete";
export type UatStatus = "Passed" | "Failed" | "Blocked" | "Not run" | "In progress";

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

export interface ChangeRequest {
  id: string;
  projectId: string;
  title: string;
  description: string;
  justification: string;
  proposedChange: string;
  priority: Priority;
  status: ChangeRequestStatus;
  requester: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImpactAssessment {
  id: string;
  changeRequestId: string;
  projectId: string;
  owner: string;
  risk: RiskLevel;
  status: ImpactStatus;
  modules: string[];
  components: string[];
  dependencies: string[];
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface UatCase {
  id: string;
  changeRequestId: string;
  title: string;
  description: string;
  tester: string;
  status: UatStatus;
  dueDate: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Release {
  id: string;
  projectId: string;
  version: string;
  plannedDate: string;
  changeRequestIds: string[];
  notes: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  displayName: string;
  role: string;
  emailUpdates: boolean;
  releaseAlerts: boolean;
  weeklyDigest: boolean;
  compactTables: boolean;
  readNotificationIds: string[];
}

export interface StoreData {
  schemaVersion: number;
  seededAt: string;
  projects: Project[];
  changeRequests: ChangeRequest[];
  impactAssessments: ImpactAssessment[];
  uatCases: UatCase[];
  releases: Release[];
  settings: Settings;
}
