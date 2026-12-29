import * as projects from "./projects";
import * as changeRequests from "./change-requests";
import * as impactAssessments from "./impact-assessments";
import * as uat from "./uat";
import * as releases from "./releases";
import * as settings from "./settings";
import type {
  ChangeRequestsRepository, ImpactAssessmentsRepository, ProjectsRepository,
  ReleasesRepository, SettingsRepository, UatRepository,
} from "./ports";

/** Local (localStorage) implementations bound to the database-agnostic ports. */
export const projectRepository: ProjectsRepository = {
  create: projects.createProject,
  update: projects.updateProject,
  remove: projects.deleteProject,
};

export const changeRequestRepository: ChangeRequestsRepository = {
  create: changeRequests.createChangeRequest,
  update: changeRequests.updateChangeRequest,
  setStatus: changeRequests.setChangeRequestStatus,
  remove: changeRequests.deleteChangeRequest,
};

export const impactRepository: ImpactAssessmentsRepository = {
  create: impactAssessments.createImpactAssessment,
  update: impactAssessments.updateImpactAssessment,
  remove: impactAssessments.deleteImpactAssessment,
};

export const uatRepository: UatRepository = {
  create: uat.createUatCase,
  update: uat.updateUatCase,
  setChecklistItem: uat.setChecklistItem,
  setStatus: uat.setUatStatus,
  reset: uat.resetUatCase,
  remove: uat.deleteUatCase,
};

export const releaseRepository: ReleasesRepository = {
  create: releases.createRelease,
  update: releases.updateRelease,
  remove: releases.deleteRelease,
};

export const settingsRepository: SettingsRepository = {
  update: settings.updateSettings,
  markNotificationsRead: settings.markNotificationsRead,
};

export * from "./ports";
