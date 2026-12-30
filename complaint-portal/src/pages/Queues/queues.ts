import { staffById } from "../../data/complaintsData";
import type { SlaTargets } from "../../data/slaStore";
import { getDelayState, needsReason } from "../../utils/delays";
import type { Complaint } from "../../types/complaints";

export interface QueueContext {
  myStaffId: string;
  targets: SlaTargets;
  now: number;
}

export interface QueueConfig {
  path: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  emptyMessage: string;
  showDelay?: boolean;
  includes: (complaint: Complaint, context: QueueContext) => boolean;
}

const active = (c: Complaint) => c.status !== "Resolved";
const notStarted = (c: Complaint) => c.status === "Open" || c.status === "Pending";
const underWay = (c: Complaint) => c.status === "In Progress" || c.status === "Escalated";
const billing = (c: Complaint) => c.category === "Billing";
const meterBilling = (c: Complaint) => c.category === "Meter Issues" || c.topic === "Meter reading";

/** Every sidebar destination that is a filtered list of complaints. AppRoutes makes one route for each. */
export const queues: QueueConfig[] = [
  {
    path: "unassigned-complaints",
    title: "Unassigned Complaints",
    subtitle: "Complaints nobody is working on yet",
    actionLabel: "Assign",
    emptyMessage: "Every active complaint has been assigned.",
    includes: (c) => active(c) && c.assignedToId === null,
  },
  {
    path: "department-complaints",
    title: "Department Complaints",
    subtitle: "Complaints assigned to staff in each department",
    emptyMessage: "No complaints have been assigned to this department.",
    includes: (c) => staffById(c.assignedToId) !== undefined,
  },
  {
    path: "assign-complaints",
    title: "Assign Complaints",
    subtitle: "Give each new complaint to the right person",
    actionLabel: "Assign",
    emptyMessage: "There is nothing waiting to be assigned.",
    includes: (c) => active(c) && c.assignedToId === null,
  },
  {
    path: "reassign-complaints",
    title: "Reassign Complaints",
    subtitle: "Move active complaints to someone else",
    actionLabel: "Reassign",
    emptyMessage: "There are no assigned complaints to move.",
    includes: (c) => active(c) && c.assignedToId !== null,
  },
  {
    path: "pending-review",
    title: "Pending Review",
    subtitle: "Complaints where work has not started",
    actionLabel: "Review",
    emptyMessage: "There is nothing waiting for review.",
    includes: notStarted,
  },
  {
    path: "explain-delays",
    title: "Explain Delays",
    subtitle: "Your late complaints that need a valid reason",
    actionLabel: "Give reason",
    emptyMessage: "None of your complaints need a reason.",
    showDelay: true,
    includes: (c, { myStaffId, targets, now }) =>
      c.assignedToId === myStaffId && needsReason(getDelayState(c, targets, now)),
  },
  {
    path: "resolution-approvals",
    title: "Resolution Approvals",
    subtitle: "Finished work waiting for a supervisor to approve",
    actionLabel: "Review",
    emptyMessage: "No resolutions are waiting for approval.",
    includes: (c) => c.submission !== undefined,
  },
  {
    path: "pending-investigation",
    title: "Pending Investigation",
    subtitle: "Complaints assigned to you that you have not started",
    actionLabel: "Open",
    emptyMessage: "You have started everything assigned to you.",
    includes: (c, { myStaffId }) => c.assignedToId === myStaffId && notStarted(c),
  },
  {
    path: "submit-resolution",
    title: "Submit Resolution",
    subtitle: "Choose a complaint you have finished and send it for approval",
    actionLabel: "Submit resolution",
    emptyMessage: "You have no work under way to submit.",
    includes: (c, { myStaffId }) => c.assignedToId === myStaffId && underWay(c) && !c.submission,
  },
  {
    path: "completed-work",
    title: "Completed Work",
    subtitle: "Complaints you have resolved",
    emptyMessage: "Complaints you resolve will appear here.",
    includes: (c, { myStaffId }) => c.assignedToId === myStaffId && c.status === "Resolved",
  },
  {
    path: "billing-complaints",
    title: "Billing Complaints",
    subtitle: "Every complaint about bills, payments and accounts",
    emptyMessage: "There are no billing complaints.",
    includes: billing,
  },
  {
    path: "payment-disputes",
    title: "Payment Disputes",
    subtitle: "Customers who disagree with a charge or payment",
    emptyMessage: "There are no payment disputes.",
    includes: (c) => c.topic === "Payment dispute",
  },
  {
    path: "meter-billing-issues",
    title: "Meter Billing Issues",
    subtitle: "Meter faults and readings that affect a customer's bill",
    emptyMessage: "There are no meter billing issues.",
    includes: meterBilling,
  },
  {
    path: "submit-findings",
    title: "Submit Findings",
    subtitle: "Choose a billing investigation and send your findings for approval",
    actionLabel: "Submit findings",
    emptyMessage: "There are no billing investigations under way.",
    includes: (c) => (billing(c) || meterBilling(c)) && underWay(c) && !c.submission,
  },
  {
    path: "resolved-complaints",
    title: "Resolved Complaints",
    subtitle: "Billing and meter complaints that have been closed",
    emptyMessage: "No billing or meter complaints have been resolved yet.",
    includes: (c) => (billing(c) || meterBilling(c)) && c.status === "Resolved",
  },
];
