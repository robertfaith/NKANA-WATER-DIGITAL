import { useMemo } from "react";

import { useAuth } from "../context/AuthContext";
import { getBranch } from "../data/branchData";
import { useComplaints } from "../data/complaintsStore";
import type { Complaint } from "../types/complaints";

/** Complaints the signed-in person may see. Branch managers only see their own branch. */
export function useVisibleComplaints(): Complaint[] {
  const { user } = useAuth();
  const all = useComplaints();
  const branch = user?.userRole === "BRANCH_MANAGER" ? user.branch : undefined;

  return useMemo(
    () => (branch ? all.filter((complaint) => getBranch(complaint.id) === branch) : all),
    [all, branch]
  );
}

/** Staff-list id of the signed-in person, or "" when they do not handle complaints themselves. */
export function useMyStaffId(): string {
  const { user } = useAuth();
  return user?.staffRecordId ?? "";
}
