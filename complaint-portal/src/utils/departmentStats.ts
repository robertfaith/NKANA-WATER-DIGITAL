import type { Complaint, Department, Staff } from "../types/complaints";

export interface StaffWorkload {
  staff: Staff;
  active: number;
  escalated: number;
  resolved: number;
  complaints: Complaint[];
}

export interface DepartmentStats {
  department: Department;
  staff: StaffWorkload[];
  active: number;
  escalated: number;
  resolved: number;
  total: number;
  /** Percentage of the department's complaints that are resolved. */
  resolutionRate: number;
}

/** A complaint belongs to the department of the person it is assigned to. */
export function buildDepartmentStats(
  complaints: Complaint[],
  staff: Staff[],
  departments: Department[]
): DepartmentStats[] {
  return departments.map((department) => {
    const members: StaffWorkload[] = staff
      .filter((member) => member.department === department && member.active !== false)
      .map((member) => {
        const assigned = complaints.filter((c) => c.assignedToId === member.id);

        return {
          staff: member,
          complaints: assigned,
          active: assigned.filter((c) => c.status !== "Resolved").length,
          escalated: assigned.filter((c) => c.status === "Escalated").length,
          resolved: assigned.filter((c) => c.status === "Resolved").length,
        };
      });

    const sum = (pick: (m: StaffWorkload) => number) =>
      members.reduce((total, member) => total + pick(member), 0);

    const active = sum((m) => m.active);
    const resolved = sum((m) => m.resolved);
    const total = active + resolved;

    return {
      department,
      staff: members,
      active,
      escalated: sum((m) => m.escalated),
      resolved,
      total,
      resolutionRate: total === 0 ? 0 : Math.round((resolved / total) * 100),
    };
  });
}

export function countUnassignedActive(complaints: Complaint[]): number {
  return complaints.filter((c) => c.assignedToId === null && c.status !== "Resolved").length;
}
