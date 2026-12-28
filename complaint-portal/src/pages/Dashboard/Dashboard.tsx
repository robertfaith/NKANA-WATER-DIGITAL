import { useMemo, useState } from "react";

import AppLayout from "../../components/layout/AppLayout";

import ActivityFeed from "../../components/layout/ActivityFeed";
import ComplaintsChart from "../../components/layout/ComplaintsChart";
import DashboardFilters, {
  buildDashboardView,
  defaultDashboardFilters,
  type ComplaintLookups,
  type DashboardFilterState,
} from "../../components/dashboard/DashboardFilters";
import DepartmentChart from "../../components/layout/DepartmentChart";
import QuickActions from "../../components/layout/QuickAction";
import RecentComplaints from "../../components/layout/RecentComplaints";
import StatCard from "../../components/layout/StatCard";
import WelcomeBanner from "../../components/layout/WelcomeBanner";

import { useAuth } from "../../context/AuthContext";
import { branches, getBranch } from "../../data/branchData";
import { staffById } from "../../data/complaintsData";
import { useComplaints } from "../../data/complaintsStore";
import { quickActions } from "../../data/dashboardData";

import bannerImage from "../../assets/slide45.jfif";

const lookups: ComplaintLookups = {
  getBranch: (complaint) => getBranch(complaint.id),
  getDepartment: (complaint) => staffById(complaint.assignedToId)?.department,
};

// The sidebar and header come from DashboardLayout, so this page is content only.
function Dashboard() {
  const { user } = useAuth();
  const allComplaints = useComplaints();
  const [filters, setFilters] = useState<DashboardFilterState>(defaultDashboardFilters);

  const myStaffRecordId = user?.staffRecordId;

  // Branch managers only see their own branch
  const lockedBranch = user?.userRole === "BRANCH_MANAGER" ? user.branch : undefined;

  const activeFilters = useMemo<DashboardFilterState>(
    () => ({ ...filters, branch: lockedBranch ?? filters.branch }),
    [filters, lockedBranch]
  );

  // Every number, chart and list below is calculated from the filtered complaints
  const view = useMemo(
    () => buildDashboardView(allComplaints, activeFilters, lookups, myStaffRecordId),
    [allComplaints, activeFilters, myStaffRecordId]
  );

  // Total shown in "Showing X of Y": everything the person is allowed to see
  const visibleTotal = useMemo(
    () => lockedBranch
      ? allComplaints.filter((complaint) => getBranch(complaint.id) === lockedBranch).length
      : allComplaints.length,
    [allComplaints, lockedBranch]
  );

  return (
    <AppLayout>
      <WelcomeBanner name={user?.staffName ?? ""} image={bannerImage} />

      <DashboardFilters
        filters={activeFilters}
        onChange={setFilters}
        branches={branches}
        total={visibleTotal}
        shown={view.count}
        canFilterMine={Boolean(myStaffRecordId)}
        lockedBranch={lockedBranch}
      />

      <section
        aria-label="Complaint statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {view.statCards.map((card) => (
          <StatCard key={card.id} {...card} />
        ))}
      </section>

      <QuickActions actions={quickActions} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ComplaintsChart series={view.series} />
        </div>
        <DepartmentChart data={view.departments} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <RecentComplaints complaints={view.recent} />
        </div>
        <ActivityFeed items={view.activity} />
      </div>
    </AppLayout>
  );
}

export default Dashboard;
