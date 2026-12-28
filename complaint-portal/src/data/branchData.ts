// PLACEHOLDER branches. Complaints don't carry a branch yet, so each sample complaint is given one here.
// Replace the names with your real branches, and read the branch from the complaint record once the backend has it.
export const branches = ["Main Branch", "North Branch", "South Branch", "East Branch"];

const branchByComplaintId: Record<string, string> = {
  "412": "Main Branch",
  "411": "North Branch",
  "410": "South Branch",
  "409": "East Branch",
  "408": "Main Branch",
  "407": "North Branch",
  "406": "South Branch",
  "405": "East Branch",
  "404": "Main Branch",
  "403": "North Branch",
  "402": "South Branch",
  "401": "East Branch",
  "400": "Main Branch",
  "399": "North Branch",
  "398": "South Branch",
  "397": "East Branch",
};

export const getBranch = (complaintId: string): string =>
  branchByComplaintId[complaintId] ?? branches[0];
