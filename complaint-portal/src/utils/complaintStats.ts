import {
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoPersonOutline,
  IoTimeOutline,
} from "react-icons/io5";

import type {
  CategoryShare,
  Complaint,
  ComplaintCategory,
  ComplaintStatData,
} from "../types/complaints";

const DAY = 86_400_000;
const received = (complaint: Complaint) => new Date(complaint.receivedAt).getTime();

const categoryColors: Record<ComplaintCategory, string> = {
  "Water Supply": "#082B46",
  Leakage: "#159BB4",
  Billing: "#8ED8E9",
  "Meter Issues": "#F2A33A",
  Other: "#C5D3DC",
};

export function buildCategoryShares(complaints: Complaint[]): CategoryShare[] {
  return (Object.keys(categoryColors) as ComplaintCategory[]).map((name) => ({
    name,
    value: complaints.filter((complaint) => complaint.category === name).length,
    color: categoryColors[name],
  }));
}

/** The four cards on the Complaints page, all counted from the same records as the table. */
export function buildComplaintStats(
  complaints: Complaint[],
  myStaffId: string,
  now: number
): ComplaintStatData[] {
  const summarise = (list: Complaint[]) => {
    const between = (from: number, to: number) =>
      list.filter((c) => received(c) > now - from * DAY && received(c) <= now - to * DAY).length;
    const current = list.filter((c) => received(c) > now - 30 * DAY).length;
    const previous = between(60, 30);

    return {
      value: String(list.length),
      change: previous === 0 ? 0 : Math.round(((current - previous) / previous) * 1000) / 10,
      changeLabel: "vs previous 30 days",
      // Received per fortnight, oldest first
      trend: [6, 5, 4, 3, 2, 1, 0].map((step) => between((step + 1) * 14, step * 14)),
    };
  };

  return [
    { id: "total", label: "Total Complaints", positiveIsGood: false, icon: IoDocumentTextOutline, accent: "blue", ...summarise(complaints) },
    { id: "resolved", label: "Resolved", positiveIsGood: true, icon: IoCheckmarkCircleOutline, accent: "green", ...summarise(complaints.filter((c) => c.status === "Resolved")) },
    { id: "pending", label: "Not Resolved", positiveIsGood: false, icon: IoTimeOutline, accent: "orange", ...summarise(complaints.filter((c) => c.status !== "Resolved")) },
    { id: "assigned", label: "Assigned to Me", positiveIsGood: false, icon: IoPersonOutline, accent: "purple", ...summarise(complaints.filter((c) => c.assignedToId === myStaffId)) },
  ];
}
