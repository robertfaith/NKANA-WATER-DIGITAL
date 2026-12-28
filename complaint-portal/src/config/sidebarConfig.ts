import type { IconType } from "react-icons";
import {
  IoHomeOutline,
  IoAlbumsOutline,
  IoAddCircleOutline,
  IoClipboardOutline,
  IoAlertCircleOutline,
  IoBusinessOutline,
  IoPeopleOutline,
  IoStatsChartOutline,
  IoNotificationsOutline,
  IoShieldCheckmarkOutline,
  IoSettingsOutline,
  IoPersonOutline,
  IoTimeOutline,
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoSearchOutline,
  IoWalletOutline,
  IoAnalyticsOutline,
  IoConstructOutline,
} from "react-icons/io5";

export type UserRole =
  | "SYSTEM_ADMIN"
  | "CUSTOMER_SERVICE"
  | "DEPARTMENT_SUPERVISOR"
  | "BRANCH_MANAGER"
  | "TECHNICAL_OFFICER"
  | "BILLING_OFFICER"
  | "MANAGEMENT";

/** Human-readable role names, e.g. for the profile card in the sidebar. */
export const roleLabels: Record<UserRole, string> = {
  SYSTEM_ADMIN: "System Administrator",
  CUSTOMER_SERVICE: "Customer Service Officer",
  DEPARTMENT_SUPERVISOR: "Department Supervisor",
  BRANCH_MANAGER: "Branch Manager",
  TECHNICAL_OFFICER: "Technical Officer",
  BILLING_OFFICER: "Billing Officer",
  MANAGEMENT: "Management",
};

export interface SidebarItem {
  label: string;
  path: string;
  icon: IconType;
}

export interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

/**
 * Returns the path of the menu item that best matches the current URL.
 * The longest match wins, so "/complaints/new" highlights "New Complaint"
 * only, not "All Complaints" as well.
 */
export function findActivePath(
  sections: SidebarSection[],
  pathname: string
): string | undefined {
  let best: string | undefined;

  for (const section of sections) {
    for (const { path } of section.items) {
      const matches = pathname === path || pathname.startsWith(`${path}/`);
      if (matches && (best === undefined || path.length > best.length)) {
        best = path;
      }
    }
  }

  return best;
}

export const sidebarConfig: Record<UserRole, SidebarSection[]> = {
  SYSTEM_ADMIN: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "All Complaints", path: "/complaints", icon: IoAlbumsOutline },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        { label: "Departments", path: "/departments", icon: IoBusinessOutline },
        { label: "Staff Management", path: "/staff", icon: IoPeopleOutline },
        { label: "Roles & Permissions", path: "/roles", icon: IoShieldCheckmarkOutline },
        { label: "Reports & Analytics", path: "/reports", icon: IoStatsChartOutline },
      ],
    },
    {
      title: "SYSTEM CONFIGURATION",
      items: [
        { label: "Complaint Categories", path: "/categories", icon: IoClipboardOutline },
        { label: "Priorities & SLA", path: "/sla", icon: IoTimeOutline },
        { label: "Notifications", path: "/notifications", icon: IoNotificationsOutline },
        { label: "Audit Logs", path: "/audit-logs", icon: IoDocumentTextOutline },
        { label: "Settings", path: "/settings", icon: IoSettingsOutline },
      ],
    },
  ],

  CUSTOMER_SERVICE: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "All Complaints", path: "/complaints", icon: IoAlbumsOutline },
        { label: "New Complaint", path: "/complaints/new", icon: IoAddCircleOutline },
      ],
    },
    {
      title: "CUSTOMER SUPPORT",
      items: [
        { label: "Unassigned Complaints", path: "/unassigned-complaints", icon: IoClipboardOutline },
        { label: "Customer Search", path: "/customers", icon: IoSearchOutline },
        { label: "Customer History", path: "/customer-history", icon: IoDocumentTextOutline },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Notifications", path: "/notifications", icon: IoNotificationsOutline },
        { label: "My Profile", path: "/profile", icon: IoPersonOutline },
      ],
    },
  ],

  DEPARTMENT_SUPERVISOR: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "Department Complaints", path: "/department-complaints", icon: IoAlbumsOutline },
      ],
    },
    {
      title: "COMPLAINT MANAGEMENT",
      items: [
        { label: "Assign Complaints", path: "/assign-complaints", icon: IoClipboardOutline },
        { label: "Reassign Complaints", path: "/reassign-complaints", icon: IoPeopleOutline },
        { label: "Escalated Complaints", path: "/escalated-complaints", icon: IoAlertCircleOutline },
      ],
    },
    {
      title: "MONITORING",
      items: [
        { label: "Pending Review", path: "/pending-review", icon: IoTimeOutline },
        { label: "Overdue Complaints", path: "/overdue-complaints", icon: IoAlertCircleOutline },
        { label: "Resolution Approvals", path: "/resolution-approvals", icon: IoCheckmarkCircleOutline },
      ],
    },
    {
      title: "REPORTS",
      items: [
        { label: "Department Reports", path: "/department-reports", icon: IoStatsChartOutline },
      ],
    },
  ],

  BRANCH_MANAGER: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "Branch Complaints", path: "/complaints", icon: IoAlbumsOutline },
      ],
    },
    {
      title: "COMPLAINT MANAGEMENT",
      items: [
        { label: "Assign Complaints", path: "/assign-complaints", icon: IoClipboardOutline },
        { label: "Escalated Complaints", path: "/escalated-complaints", icon: IoAlertCircleOutline },
        { label: "Overdue Complaints", path: "/overdue-complaints", icon: IoTimeOutline },
        { label: "Resolution Approvals", path: "/resolution-approvals", icon: IoCheckmarkCircleOutline },
      ],
    },
    {
      title: "BRANCH TEAM",
      items: [
        { label: "Branch Staff", path: "/staff", icon: IoPeopleOutline },
        { label: "Departments", path: "/departments", icon: IoBusinessOutline },
      ],
    },
    {
      title: "REPORTS",
      items: [
        { label: "Branch Reports", path: "/reports", icon: IoStatsChartOutline },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Notifications", path: "/notifications", icon: IoNotificationsOutline },
        { label: "My Profile", path: "/profile", icon: IoPersonOutline },
      ],
    },
  ],

  TECHNICAL_OFFICER: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "Assigned to Me", path: "/assigned-to-me", icon: IoClipboardOutline },
      ],
    },
    {
      title: "WORK MANAGEMENT",
      items: [
        { label: "In Progress", path: "/in-progress", icon: IoConstructOutline },
        { label: "Pending Investigation", path: "/pending-investigation", icon: IoTimeOutline },
        { label: "Submit Resolution", path: "/submit-resolution", icon: IoCheckmarkCircleOutline },
      ],
    },
    {
      title: "HISTORY",
      items: [
        { label: "Completed Work", path: "/completed-work", icon: IoDocumentTextOutline },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Notifications", path: "/notifications", icon: IoNotificationsOutline },
        { label: "My Profile", path: "/profile", icon: IoPersonOutline },
      ],
    },
  ],

  BILLING_OFFICER: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: IoHomeOutline },
        { label: "Billing Complaints", path: "/billing-complaints", icon: IoWalletOutline },
      ],
    },
    {
      title: "INVESTIGATIONS",
      items: [
        { label: "Assigned to Me", path: "/assigned-to-me", icon: IoClipboardOutline },
        { label: "Payment Disputes", path: "/payment-disputes", icon: IoWalletOutline },
        { label: "Meter Billing Issues", path: "/meter-billing-issues", icon: IoSearchOutline },
        { label: "Account Verification", path: "/account-verification", icon: IoShieldCheckmarkOutline },
      ],
    },
    {
      title: "RESOLUTION",
      items: [
        { label: "Submit Findings", path: "/submit-findings", icon: IoDocumentTextOutline },
        { label: "Resolved Complaints", path: "/resolved-complaints", icon: IoCheckmarkCircleOutline },
      ],
    },
  ],

  MANAGEMENT: [
    {
      title: "MAIN MENU",
      items: [
        { label: "Executive Dashboard", path: "/dashboard", icon: IoHomeOutline },
      ],
    },
    {
      title: "MONITORING",
      items: [
        { label: "All Complaints", path: "/complaints", icon: IoAlbumsOutline },
        { label: "Department Performance", path: "/department-performance", icon: IoBusinessOutline },
        { label: "SLA Performance", path: "/sla-performance", icon: IoTimeOutline },
      ],
    },
    {
      title: "ANALYTICS & REPORTS",
      items: [
        { label: "Complaint Trends", path: "/complaint-trends", icon: IoAnalyticsOutline },
        { label: "Management Reports", path: "/management-reports", icon: IoStatsChartOutline },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Notifications", path: "/notifications", icon: IoNotificationsOutline },
        { label: "My Profile", path: "/profile", icon: IoPersonOutline },
      ],
    },
  ],
};
