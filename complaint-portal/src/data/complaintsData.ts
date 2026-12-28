// Placeholder data only. Replace with API responses once the backend is connected.
import {
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoPersonOutline,
  IoTimeOutline,
} from "react-icons/io5";

import type {
  CategoryShare,
  Complaint,
  ProgressEntry,
  Staff,
  ComplaintStatData,
  DateRange,
  StatusFilter,
} from "../types/complaints";

export const statusFilters: StatusFilter[] = [
  "All",
  "Open",
  "In Progress",
  "Resolved",
  "Escalated",
];

export const dateRanges: { key: DateRange; label: string; days: number }[] = [
  { key: "7d", label: "Last 7 Days", days: 7 },
  { key: "30d", label: "Last 30 Days", days: 30 },
  { key: "90d", label: "Last 90 Days", days: 90 },
];

export const complaintStats: ComplaintStatData[] = [
  {
    id: "total",
    label: "Total Complaints",
    value: "1,248",
    change: 12.5,
    changeLabel: "vs last month",
    positiveIsGood: false,
    icon: IoDocumentTextOutline,
    accent: "blue",
    trend: [38, 44, 41, 52, 49, 58, 63],
  },
  {
    id: "resolved",
    label: "Resolved",
    value: "982",
    change: 8.2,
    changeLabel: "vs last month",
    positiveIsGood: true,
    icon: IoCheckmarkCircleOutline,
    accent: "green",
    trend: [28, 31, 35, 33, 41, 44, 48],
  },
  {
    id: "pending",
    label: "Pending",
    value: "214",
    change: -3.1,
    changeLabel: "vs last month",
    positiveIsGood: false,
    icon: IoTimeOutline,
    accent: "orange",
    trend: [22, 20, 23, 19, 18, 17, 15],
  },
  {
    id: "assigned",
    label: "Assigned to Me",
    value: "36",
    change: 5.4,
    changeLabel: "vs last month",
    positiveIsGood: false,
    icon: IoPersonOutline,
    accent: "purple",
    trend: [6, 8, 7, 9, 8, 10, 9],
  },
];

export const categoryShares: CategoryShare[] = [
  { name: "Water Supply", value: 480, color: "#082B46" },
  { name: "Leakage", value: 312, color: "#159BB4" },
  { name: "Billing", value: 218, color: "#8ED8E9" },
  { name: "Meter Issues", value: 147, color: "#F2A33A" },
  { name: "Other", value: 91, color: "#C5D3DC" },
];

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

const seed: Omit<Complaint, "history">[] = [
  {
    id: "412",
    reference: "NWC-2026-0412",
    description: "No water supply in Matero since Monday morning",
    category: "Water Supply",
    status: "Escalated",
    priority: "Critical",
    receivedAt: daysAgo(0),
    assignedToId: "stf-1",
  },
  {
    id: "411",
    reference: "NWC-2026-0411",
    description: "Water leak on Great North Road near the roundabout",
    category: "Leakage",
    status: "In Progress",
    priority: "High",
    receivedAt: daysAgo(0),
    assignedToId: "stf-3",
  },
  {
    id: "410",
    reference: "NWC-2026-0410",
    description: "Billing issue: charged twice for November",
    category: "Billing",
    status: "In Progress",
    priority: "Medium",
    receivedAt: daysAgo(1),
    assignedToId: "stf-4",
  },
  {
    id: "409",
    reference: "NWC-2026-0409",
    description: "Low water pressure in Kanyama",
    category: "Water Supply",
    status: "Resolved",
    priority: "Low",
    receivedAt: daysAgo(1),
    assignedToId: "stf-1",
  },
  {
    id: "408",
    reference: "NWC-2026-0408",
    description: "Faulty water meter at plot 214, Chilenje",
    category: "Meter Issues",
    status: "In Progress",
    priority: "Medium",
    receivedAt: daysAgo(2),
    assignedToId: "stf-1",
  },
  {
    id: "407",
    reference: "NWC-2026-0407",
    description: "Burst pipe near Kabulonga Primary School",
    category: "Leakage",
    status: "Escalated",
    priority: "Critical",
    receivedAt: daysAgo(3),
    assignedToId: "stf-2",
  },
  {
    id: "406",
    reference: "NWC-2026-0406",
    description: "Discoloured water from household taps in Chelston",
    category: "Water Supply",
    status: "Escalated",
    priority: "High",
    receivedAt: daysAgo(4),
    assignedToId: "stf-1",
  },
  {
    id: "405",
    reference: "NWC-2026-0405",
    description: "Incorrect meter reading on December bill",
    category: "Billing",
    status: "Open",
    priority: "Low",
    receivedAt: daysAgo(6),
    assignedToId: null,
  },
  {
    id: "404",
    reference: "NWC-2026-0404",
    description: "Meter not registering consumption in Woodlands",
    category: "Meter Issues",
    status: "Escalated",
    priority: "Medium",
    receivedAt: daysAgo(8),
    assignedToId: "stf-5",
  },
  {
    id: "403",
    reference: "NWC-2026-0403",
    description: "Low water pressure in Garden Compound",
    category: "Water Supply",
    status: "Resolved",
    priority: "Low",
    receivedAt: daysAgo(12),
    assignedToId: "stf-3",
  },
  {
    id: "402",
    reference: "NWC-2026-0402",
    description: "Illegal connection reported in Chawama",
    category: "Other",
    status: "In Progress",
    priority: "High",
    receivedAt: daysAgo(16),
    assignedToId: "stf-1",
  },
  {
    id: "401",
    reference: "NWC-2026-0401",
    description: "Leaking communal tap in Mandevu",
    category: "Leakage",
    status: "Resolved",
    priority: "Medium",
    receivedAt: daysAgo(21),
    assignedToId: "stf-2",
  },
  {
    id: "400",
    reference: "NWC-2026-0400",
    description: "Disconnection notice received despite payment",
    category: "Billing",
    status: "Pending",
    priority: "High",
    receivedAt: daysAgo(33),
    assignedToId: null,
  },
  {
    id: "399",
    reference: "NWC-2026-0399",
    description: "No water supply in Ng'ombe since Sunday",
    category: "Water Supply",
    status: "Resolved",
    priority: "High",
    receivedAt: daysAgo(48),
    assignedToId: "stf-1",
  },
  {
    id: "398",
    reference: "NWC-2026-0398",
    description: "Replacement meter request in Emmasdale",
    category: "Meter Issues",
    status: "Resolved",
    priority: "Low",
    receivedAt: daysAgo(70),
    assignedToId: "stf-3",
  },
  {
    id: "397",
    reference: "NWC-2026-0397",
    description: "Sewer overflow reported near Soweto Market",
    category: "Other",
    status: "Escalated",
    priority: "Critical",
    receivedAt: daysAgo(85),
    assignedToId: "stf-2",
  },
];

export const staff: Staff[] = [
  { id: "stf-1", name: "Mwansa Chileshe", role: "Customer Care Officer", department: "Customer Care" },
  { id: "stf-2", name: "Chanda Mulenga", role: "Field Supervisor", department: "Technical Operations" },
  { id: "stf-3", name: "Natasha Phiri", role: "Pipeline Technician", department: "Technical Operations" },
  { id: "stf-4", name: "Joseph Zulu", role: "Billing Officer", department: "Billing" },
  { id: "stf-5", name: "Mutinta Hamoonga", role: "Meter Services Technician", department: "Technical Operations" },
  { id: "stf-6", name: "Peter Mwale", role: "Customer Care Officer", department: "Customer Care" },
];

export const staffById = (id: string | null) =>
  id ? staff.find((member) => member.id === id) : undefined;

// Builds placeholder history from each record. A real backend will supply this.
function buildHistory(complaint: Omit<Complaint, "history">): ProgressEntry[] {
  const start = new Date(complaint.receivedAt).getTime();
  const now = Date.now();
  const at = (hours: number) =>
    new Date(Math.min(start + hours * 3_600_000, now)).toISOString();

  const assignee = staffById(complaint.assignedToId);
  const started = ["In Progress", "Escalated", "Resolved"].includes(complaint.status);

  const entries: ProgressEntry[] = [
    {
      id: `${complaint.id}-1`,
      at: at(0),
      title: "Complaint received",
      note: `Logged under ${complaint.category}.`,
      actor: "Customer Care",
    },
  ];

  if (assignee) {
    entries.push({
      id: `${complaint.id}-2`,
      at: at(2),
      title: `Assigned to ${assignee.name}`,
      actor: "Customer Care",
    });
  }

  if (assignee && started) {
    entries.push({
      id: `${complaint.id}-3`,
      at: at(6),
      title: "Work started",
      note: "Team dispatched to investigate the problem.",
      actor: assignee.name,
    });
  }

  if (assignee && complaint.status === "Escalated") {
    entries.push({
      id: `${complaint.id}-4`,
      at: at(10),
      title: "Escalated to supervisor",
      note: "Needs supervisor attention before work can continue.",
      actor: assignee.name,
    });
  }

  if (assignee && complaint.status === "Resolved") {
    entries.push({
      id: `${complaint.id}-5`,
      at: at(30),
      title: "Marked as resolved",
      note: "Customer notified that the issue has been fixed.",
      actor: assignee.name,
    });
  }

  return entries;
}

export const initialComplaints: Complaint[] = seed.map((complaint) => ({
  ...complaint,
  history: buildHistory(complaint),
}));
