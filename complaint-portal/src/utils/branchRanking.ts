import type { Complaint } from "../types/complaints";

export interface BranchRank {
  branch: string;
  complaints: Complaint[];
  total: number;
  active: number;
  overdue: number;
  /** 1 is the highest. Branches with the same number share a rank. */
  rank: number;
}

export type RankBy = "active" | "total" | "overdue";

export function rankBranches(
  complaints: Complaint[],
  branches: string[],
  getBranch: (id: string) => string,
  isOverdue: (complaint: Complaint) => boolean,
  rankBy: RankBy
): BranchRank[] {
  const rows = branches.map((branch) => {
    const list = complaints.filter((complaint) => getBranch(complaint.id) === branch);
    return {
      branch,
      complaints: list,
      total: list.length,
      active: list.filter((complaint) => complaint.status !== "Resolved").length,
      overdue: list.filter(isOverdue).length,
    };
  });

  return rows
    .map((row) => ({ ...row, rank: 1 + rows.filter((other) => other[rankBy] > row[rankBy]).length }))
    .sort((a, b) => a.rank - b.rank || b.total - a.total || a.branch.localeCompare(b.branch));
}
