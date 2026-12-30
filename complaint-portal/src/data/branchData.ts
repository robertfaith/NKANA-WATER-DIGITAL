import { findComplaint } from "./complaintsStore";

/** Filled in when the portal loads. The names come from the database. */
export const branches: string[] = [];
export const setBranches = (names: string[]) => branches.splice(0, branches.length, ...names);

export const getBranch = (complaintId: string): string => findComplaint(complaintId)?.branch ?? "";
