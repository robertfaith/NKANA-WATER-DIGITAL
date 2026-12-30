import type { UserRole } from "./sidebarConfig";

/** Who can give complaints to people, change their priority and join reports. */
export const assigners: UserRole[] = [
  "DEPARTMENT_SUPERVISOR", "BRANCH_MANAGER", "SYSTEM_ADMIN", "CUSTOMER_SERVICE", "MANAGEMENT",
];
export const staffManagers: UserRole[] = ["SYSTEM_ADMIN", "BRANCH_MANAGER"];
export const outageSenders: UserRole[] = ["SYSTEM_ADMIN", "MANAGEMENT", "BRANCH_MANAGER", "DEPARTMENT_SUPERVISOR"];

/** Who can approve finished work and decide whether a delay reason is valid. The server checks all of these too. */
export const approvers: UserRole[] = ["DEPARTMENT_SUPERVISOR", "BRANCH_MANAGER", "SYSTEM_ADMIN"];
