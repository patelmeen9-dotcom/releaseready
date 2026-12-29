import type { StoreData } from "./types";

export const SCHEMA_VERSION = 1;

const t = (iso: string) => iso;

export function createSeedData(): StoreData {
  return {
    schemaVersion: SCHEMA_VERSION,
    seededAt: t("2026-12-05T09:00:00.000Z"),
    projects: [
      { id: "payments", name: "Payments Platform", description: "Modernizing global payment processing and settlement experiences.", owner: "Ava Patel", team: "Payments", status: "Active", color: "bg-indigo-100 text-indigo-800", createdAt: t("2026-09-02T09:00:00.000Z"), updatedAt: t("2026-12-04T10:00:00.000Z") },
      { id: "customer-hub", name: "Customer Hub", description: "A unified customer profile and self-service experience.", owner: "Noah Williams", team: "Customer Experience", status: "Active", color: "bg-sky-100 text-sky-800", createdAt: t("2026-09-10T09:00:00.000Z"), updatedAt: t("2026-12-03T10:00:00.000Z") },
      { id: "identity", name: "Identity & Access", description: "Secure authentication, authorization, and account lifecycle services.", owner: "Mia Thompson", team: "Platform Security", status: "Active", color: "bg-violet-100 text-violet-800", createdAt: t("2026-09-15T09:00:00.000Z"), updatedAt: t("2026-12-02T10:00:00.000Z") },
      { id: "billing", name: "Billing Modernization", description: "Rebuilding invoicing and revenue operations for scale.", owner: "Ethan Brooks", team: "Finance Systems", status: "Planning", color: "bg-amber-100 text-amber-900", createdAt: t("2026-10-01T09:00:00.000Z"), updatedAt: t("2026-11-28T10:00:00.000Z") },
      { id: "analytics", name: "Analytics Workspace", description: "Self-serve reporting and trusted product insights.", owner: "Jordan Rivera", team: "Data Products", status: "Active", color: "bg-emerald-100 text-emerald-800", createdAt: t("2026-10-06T09:00:00.000Z"), updatedAt: t("2026-11-25T10:00:00.000Z") },
      { id: "mobile", name: "Mobile App Refresh", description: "A faster, more accessible mobile experience for customers.", owner: "Kai Liu", team: "Mobile", status: "On hold", color: "bg-rose-100 text-rose-800", createdAt: t("2026-10-12T09:00:00.000Z"), updatedAt: t("2026-11-20T10:00:00.000Z") },
    ],
    changeRequests: [
      { id: "CR-2421", projectId: "payments", title: "Add multi-currency settlement support", description: "Extend settlement to support customer local currencies.", justification: "Enterprise customers operating across regions need settlement in their local currency to reduce conversion costs and simplify reconciliation.", proposedChange: "Extend the settlement service to accept currency preferences, normalize exchange rates at authorization, and expose settlement currency in the reconciliation export.", priority: "High", status: "In review", requester: "Ava Patel", createdAt: t("2026-11-24T09:00:00.000Z"), updatedAt: t("2026-12-05T08:42:00.000Z") },
      { id: "CR-2418", projectId: "customer-hub", title: "Customer profile data export", description: "Provide a portable copy of customer profile data.", justification: "Support teams need a reliable way to provide customers with a portable copy of their account profile data.", proposedChange: "Add a scoped export endpoint and an audited self-service action that produces a signed, time-limited archive.", priority: "Medium", status: "UAT in progress", requester: "Noah Williams", createdAt: t("2026-11-23T09:00:00.000Z"), updatedAt: t("2026-12-05T08:00:00.000Z") },
      { id: "CR-2415", projectId: "identity", title: "Update SSO token refresh policy", description: "Rotate refresh tokens on use.", justification: "Short-lived refresh tokens reduce exposure while maintaining a smooth sign-in experience for managed devices.", proposedChange: "Rotate refresh tokens on use and invalidate the previous token after a configurable grace period.", priority: "Low", status: "Approved", requester: "Mia Thompson", createdAt: t("2026-11-22T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "CR-2412", projectId: "billing", title: "Invoice reconciliation automation", description: "Automate matching of payment events to invoices.", justification: "Manual reconciliation is creating avoidable month-end delays and makes exceptions difficult to trace.", proposedChange: "Match incoming payment events to invoices, produce an exception queue, and retain an auditable decision history.", priority: "High", status: "Impact assessment", requester: "Ethan Brooks", createdAt: t("2026-11-21T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "CR-2409", projectId: "analytics", title: "Add role-based report sharing", description: "Controlled report sharing by role.", justification: "Teams need controlled report sharing without broadening workspace access.", proposedChange: "Allow owners to share reports with named roles and revoke access from the report settings.", priority: "Medium", status: "Draft", requester: "Jordan Rivera", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-11-25T09:00:00.000Z") },
      { id: "CR-2405", projectId: "payments", title: "Retry policy for webhook delivery", description: "Bounded retries and dead-letter visibility for webhooks.", justification: "Transient downstream failures can currently cause missed partner events and manual recovery work.", proposedChange: "Introduce bounded exponential backoff, dead-letter visibility, and a controlled replay action.", priority: "Critical", status: "In review", requester: "Priya Shah", createdAt: t("2026-11-18T09:00:00.000Z"), updatedAt: t("2026-11-24T09:00:00.000Z") },
    ],
    impactAssessments: [
      { id: "IA-1001", changeRequestId: "CR-2421", projectId: "payments", owner: "Ava Patel", risk: "High", status: "In progress", modules: ["Settlement", "Ledger", "Finance reporting"], components: ["settlement-worker", "ledger-api", "recon-export"], dependencies: ["FX rate service", "Finance data pipeline", "Partner bank adapter"], summary: "Cross-service data contract changes and rate precision require coordinated rollout. Finance reporting needs a backfill plan before production enablement.", createdAt: t("2026-11-25T09:00:00.000Z"), updatedAt: t("2026-12-05T08:42:00.000Z") },
      { id: "IA-1002", changeRequestId: "CR-2412", projectId: "billing", owner: "Ethan Brooks", risk: "Medium", status: "Needs review", modules: ["Invoicing", "Ledger", "Operations"], components: ["invoice-matcher", "ledger-adapter", "exception-queue"], dependencies: ["Payment event stream", "Finance ownership mapping"], summary: "New matching workflow touches month-end operations. Exception ownership and retention policy need sign-off before test planning.", createdAt: t("2026-11-22T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "IA-1003", changeRequestId: "CR-2405", projectId: "payments", owner: "Priya Shah", risk: "High", status: "In progress", modules: ["Webhooks", "Partner portal", "Observability"], components: ["delivery-dispatcher", "dead-letter-store", "replay-console"], dependencies: ["Queue cluster capacity", "Partner rate limits", "Alerting rules"], summary: "Retry volume can rise sharply during partner outages. Capacity limits and replay protections must be validated before rollout.", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-11-24T09:00:00.000Z") },
      { id: "IA-1004", changeRequestId: "CR-2415", projectId: "identity", owner: "Mia Thompson", risk: "Low", status: "Complete", modules: ["Authentication", "Session management"], components: ["token-service", "session-store"], dependencies: ["Identity gateway"], summary: "Contained change with backwards-compatible token rotation. Monitoring and rollback instructions are documented.", createdAt: t("2026-11-23T09:00:00.000Z"), updatedAt: t("2026-11-23T09:00:00.000Z") },
    ],
    uatCases: [
      { id: "UAT-0841", changeRequestId: "CR-2421", title: "Settle an international card payment in local currency", description: "Verify the settlement service honors a supported customer currency and records the applied exchange rate.", tester: "Kai Liu", status: "Passed", dueDate: "2026-12-10", checklist: [
        { id: "UAT-0841-1", label: "Create a test payment for a supported international currency", checked: true },
        { id: "UAT-0841-2", label: "Confirm the authorization response includes the settlement currency", checked: true },
        { id: "UAT-0841-3", label: "Verify the ledger entry and reconciliation export use the same rate", checked: true },
        { id: "UAT-0841-4", label: "Confirm the audit event contains the original and settled amounts", checked: true },
      ], createdAt: t("2026-11-26T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "UAT-0842", changeRequestId: "CR-2421", title: "Handle an unavailable exchange rate", description: "Confirm a payment is safely held when no current exchange rate is available.", tester: "Ava Patel", status: "Blocked", dueDate: "2026-12-10", checklist: [
        { id: "UAT-0842-1", label: "Simulate an unavailable FX rate response", checked: true },
        { id: "UAT-0842-2", label: "Confirm no settlement is created", checked: false },
        { id: "UAT-0842-3", label: "Verify the payment is visible in the exception queue", checked: false },
        { id: "UAT-0842-4", label: "Confirm retry is available after rates recover", checked: false },
      ], createdAt: t("2026-11-26T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "UAT-0838", changeRequestId: "CR-2418", title: "Export profile data with verified identity", description: "Validate that a verified customer can request and download a portable profile archive.", tester: "Noah Williams", status: "Passed", dueDate: "2026-12-09", checklist: [
        { id: "UAT-0838-1", label: "Sign in as a verified customer", checked: true },
        { id: "UAT-0838-2", label: "Request a profile data export", checked: true },
        { id: "UAT-0838-3", label: "Confirm the archive link expires as configured", checked: true },
        { id: "UAT-0838-4", label: "Verify the export action is recorded in the audit history", checked: true },
      ], createdAt: t("2026-11-25T09:00:00.000Z"), updatedAt: t("2026-12-03T09:00:00.000Z") },
      { id: "UAT-0839", changeRequestId: "CR-2418", title: "Prevent access to another customer's export", description: "Check that export archives remain isolated to the requesting account.", tester: "Mia Thompson", status: "Not run", dueDate: "2026-12-11", checklist: [
        { id: "UAT-0839-1", label: "Request an export for account A", checked: false },
        { id: "UAT-0839-2", label: "Authenticate as account B", checked: false },
        { id: "UAT-0839-3", label: "Attempt to access account A's archive", checked: false },
        { id: "UAT-0839-4", label: "Confirm the request is denied and logged", checked: false },
      ], createdAt: t("2026-11-25T09:00:00.000Z"), updatedAt: t("2026-11-25T09:00:00.000Z") },
      { id: "UAT-0827", changeRequestId: "CR-2415", title: "Rotate refresh token on use", description: "Confirm token rotation preserves a valid session and invalidates the previous credential.", tester: "Jordan Rivera", status: "Passed", dueDate: "2026-12-08", checklist: [
        { id: "UAT-0827-1", label: "Authenticate and obtain a refresh token", checked: true },
        { id: "UAT-0827-2", label: "Refresh the session once", checked: true },
        { id: "UAT-0827-3", label: "Verify a new token is returned", checked: true },
        { id: "UAT-0827-4", label: "Confirm the previous token cannot be reused", checked: true },
      ], createdAt: t("2026-11-24T09:00:00.000Z"), updatedAt: t("2026-12-02T09:00:00.000Z") },
      { id: "UAT-0819", changeRequestId: "CR-2405", title: "Retry transient webhook delivery failure", description: "Verify bounded retries and dead-letter handling for repeated partner endpoint failures.", tester: "Priya Shah", status: "Failed", dueDate: "2026-12-09", checklist: [
        { id: "UAT-0819-1", label: "Configure a partner endpoint to return a transient error", checked: true },
        { id: "UAT-0819-2", label: "Trigger a webhook delivery", checked: true },
        { id: "UAT-0819-3", label: "Verify backoff attempts stay within configured limits", checked: false },
        { id: "UAT-0819-4", label: "Confirm exhausted deliveries appear in the dead-letter view", checked: false },
      ], createdAt: t("2026-11-22T09:00:00.000Z"), updatedAt: t("2026-12-01T09:00:00.000Z") },
    ],
    releases: [
      { id: "REL-28", projectId: "payments", version: "2.8.0", plannedDate: "2026-12-12", changeRequestIds: ["CR-2421", "CR-2405"], notes: "FX rate fallback test blocked; partner capacity sign-off pending.", owner: "Ava Patel", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-12-04T09:00:00.000Z") },
      { id: "REL-42", projectId: "customer-hub", version: "4.2", plannedDate: "2026-12-16", changeRequestIds: ["CR-2418"], notes: "Final privacy regression suite is scheduled.", owner: "Noah Williams", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-12-03T09:00:00.000Z") },
      { id: "REL-31", projectId: "identity", version: "3.1.0", plannedDate: "2026-12-22", changeRequestIds: ["CR-2415"], notes: "Token refresh change is approved; remaining UAT cases are assigned.", owner: "Mia Thompson", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-12-02T09:00:00.000Z") },
      { id: "REL-16", projectId: "billing", version: "1.6", plannedDate: "2026-12-29", changeRequestIds: ["CR-2412"], notes: "Invoice reconciliation impact review needs finance operations sign-off.", owner: "Ethan Brooks", createdAt: t("2026-11-20T09:00:00.000Z"), updatedAt: t("2026-11-28T09:00:00.000Z") },
    ],
    settings: {
      displayName: "Morgan Chen",
      role: "Release manager",
      emailUpdates: true,
      releaseAlerts: true,
      weeklyDigest: false,
      compactTables: false,
      readNotificationIds: [],
    },
  };
}
