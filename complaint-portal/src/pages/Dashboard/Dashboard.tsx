import {
  IoAlbumsOutline,
  IoCheckmarkCircleOutline,
  IoPeopleOutline,
  IoPersonAddOutline,
  IoStatsChartOutline,
  IoTimeOutline,
  IoWarningOutline,
} from "react-icons/io5";

import heroImage from "../../assets/hero.png";
import ActivityFeed from "../../components/layout/ActivityFeed";
import ComplaintsChart from "../../components/layout/ComplaintsChart";
import QuickAction from "../../components/layout/QuickAction";
import RecentComplaints from "../../components/layout/RecentComplaints";
import StatCard from "../../components/layout/StatCard";
import WelcomeBanner from "../../components/layout/WelcomeBanner";
import type {
  ActivityItem,
  ComplaintsPoint,
  QuickActionData,
  RangeKey,
  RecentComplaint,
  StatCardData,
} from "../../types/dashboard";

const stats: StatCardData[] = [
  { label: "Total complaints", value: 1248, change: 12.5, changeLabel: "vs last month", positiveIsGood: false, icon: IoAlbumsOutline, accent: "navy" },
  { label: "Pending", value: 86, change: -8.2, changeLabel: "vs last month", positiveIsGood: false, icon: IoTimeOutline, accent: "amber" },
  { label: "In progress", value: 142, change: 5.4, changeLabel: "vs last month", positiveIsGood: true, icon: IoPeopleOutline, accent: "turquoise" },
  { label: "Resolved", value: 968, change: 18.1, changeLabel: "vs last month", positiveIsGood: true, icon: IoCheckmarkCircleOutline, accent: "green" },
  { label: "Escalated", value: 52, change: 3.1, changeLabel: "vs last month", positiveIsGood: false, icon: IoWarningOutline, accent: "amber" },
];

const chartData: Record<RangeKey, ComplaintsPoint[]> = {
  "7d": [
    { label: "Mon", received: 18, resolved: 14 },
    { label: "Tue", received: 24, resolved: 19 },
    { label: "Wed", received: 21, resolved: 17 },
    { label: "Thu", received: 30, resolved: 22 },
    { label: "Fri", received: 27, resolved: 25 },
    { label: "Sat", received: 16, resolved: 15 },
    { label: "Sun", received: 20, resolved: 18 },
  ],
  "30d": [
    { label: "Week 1", received: 82, resolved: 68 },
    { label: "Week 2", received: 96, resolved: 81 },
    { label: "Week 3", received: 88, resolved: 76 },
    { label: "Week 4", received: 104, resolved: 91 },
  ],
  "90d": [
    { label: "Jan", received: 310, resolved: 278 },
    { label: "Feb", received: 286, resolved: 264 },
    { label: "Mar", received: 344, resolved: 302 },
  ],
};

const actions: QuickActionData[] = [
  { id: "new", label: "New complaint", description: "Register customer complaint", to: "/complaints/new", icon: IoPersonAddOutline },
  { id: "complaints", label: "All complaints", description: "View complaint records", to: "/complaints", icon: IoAlbumsOutline },
  { id: "assigned", label: "Assigned to me", description: "View your assignments", to: "/assigned-to-me", icon: IoPeopleOutline },
  { id: "reports", label: "Generate report", description: "Open reports and analytics", to: "/reports", icon: IoStatsChartOutline },
];

const recentComplaints: RecentComplaint[] = [
  { id: "1", reference: "NW-2026-001", description: "Low water pressure at residence", status: "In Progress", receivedAt: "2026-12-23T08:15:00" },
  { id: "2", reference: "NW-2026-002", description: "Incorrect meter reading", status: "Pending", receivedAt: "2026-12-23T07:40:00" },
  { id: "3", reference: "NW-2026-003", description: "Burst pipe reported", status: "Escalated", receivedAt: "2026-12-22T16:20:00" },
];

const activities: ActivityItem[] = [
  { id: "1", type: "assigned", message: "Complaint NW-2026-001 was assigned", time: "10 minutes ago" },
  { id: "2", type: "resolved", message: "Complaint NW-2025-998 was resolved", time: "35 minutes ago" },
  { id: "3", type: "escalated", message: "Complaint NW-2026-003 was escalated", time: "1 hour ago" },
];

export default function Dashboard() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <WelcomeBanner name="Robert Mumba" image={heroImage} />

      <section aria-label="Complaint statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </section>

      <QuickAction actions={actions} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <ComplaintsChart series={chartData} />
        <ActivityFeed items={activities} />
      </div>

      <RecentComplaints complaints={recentComplaints} />
    </div>
  );
}
