import { useMemo, useState } from "react";

import SelectFilter from "../../components/common/SelectFilter";
import PageBanner from "../../components/layout/PageBanner";
import CategoryChart from "../../components/reports/CategoryChart";
import DepartmentLoadChart from "../../components/reports/DepartmentLoadChart";
import KpiCards from "../../components/reports/KpiCards";
import PriorityChart from "../../components/reports/PriorityChart";
import ReportsToolbar from "../../components/reports/ReportsToolbar";
import StaffPerformanceTable from "../../components/reports/StaffPerformanceTable";
import TrendChart from "../../components/reports/TrendChart";

import { staffById } from "../../data/complaintsData";
import { departmentOptions } from "../../data/staffOptions";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import type { DateRange, Department } from "../../types/complaints";
import { downloadCsv } from "../../utils/exportCsv";
import {
  averageResolutionMs,
  buildStaffPerformance,
  buildTrend,
  countByCategory,
  countByDepartment,
  countByPriority,
  formatDuration,
  getResolvedAt,
  receivedInRange,
} from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

interface ReportsProps {
  title?: string;
  subtitle?: string;
  /** "trends" and "departments" show only the matching charts. */
  view?: "full" | "trends" | "departments";
  /** Adds a department picker. */
  byDepartment?: boolean;
}

function Reports({
  title = "Reports & Analytics",
  subtitle = "Understand how complaints are being received, assigned and resolved",
  view = "full",
  byDepartment = false,
}: ReportsProps) {
  const visibleComplaints = useVisibleComplaints();
  const [department, setDepartment] = useState<"All" | Department>("All");
  const allComplaints = useMemo(
    () =>
      department === "All"
        ? visibleComplaints
        : visibleComplaints.filter(
            (complaint) => staffById(complaint.assignedToId)?.department === department
          ),
    [visibleComplaints, department]
  );
  const [now] = useState(() => Date.now());
  const [range, setRange] = useState<DateRange>("30d");

  const report = useMemo(() => {
    const cohort = receivedInRange(allComplaints, range, now);
    const avgMs = averageResolutionMs(cohort);

    return {
      now,
      cohort,
      resolved: cohort.filter((complaint) => complaint.status === "Resolved").length,
      escalated: cohort.filter((complaint) => complaint.status === "Escalated").length,
      averageResolution: avgMs === null ? null : formatDuration(avgMs),
      trend: buildTrend(cohort, range, now),
      byCategory: countByCategory(cohort),
      byPriority: countByPriority(cohort),
      byDepartment: countByDepartment(cohort),
      staffRows: buildStaffPerformance(cohort),
    };
  }, [allComplaints, range, now]);

  const handleExport = () => {
    const header = [
      "Reference",
      "Description",
      "Category",
      "Status",
      "Priority",
      "Assigned to",
      "Date received",
      "Date resolved",
    ];

    const rows = report.cohort.map((complaint) => {
      const resolvedAt = getResolvedAt(complaint);

      return [
        complaint.reference,
        complaint.description,
        complaint.category,
        complaint.status,
        complaint.priority,
        staffById(complaint.assignedToId)?.name ?? "Unassigned",
        isoDate(new Date(complaint.receivedAt).getTime()),
        resolvedAt === undefined ? "" : isoDate(resolvedAt),
      ];
    });

    downloadCsv(`nkana-complaints-report-${range}-${isoDate(report.now)}.csv`, [header, ...rows]);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title={title}
        subtitle={subtitle}
        image={bannerImage}
      />

      {byDepartment && (
        <SelectFilter
          label="Department"
          value={department}
          onChange={(value) => setDepartment(value as "All" | Department)}
          options={["All", ...departmentOptions]}
        />
      )}

      <ReportsToolbar
        range={range}
        onRangeChange={setRange}
        onExport={handleExport}
        canExport={report.cohort.length > 0}
      />

      <KpiCards
        received={report.cohort.length}
        resolved={report.resolved}
        escalated={report.escalated}
        averageResolution={report.averageResolution}
      />

      {view !== "departments" && (
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <TrendChart data={report.trend} />
        </div>
        <CategoryChart data={report.byCategory} />
      </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        {view !== "departments" && <PriorityChart data={report.byPriority} />}
        {view !== "trends" && <DepartmentLoadChart data={report.byDepartment} />}
      </div>

      {view !== "trends" && <StaffPerformanceTable rows={report.staffRows} />}

      <p className="text-xs leading-5 text-[#6F7F8A]">
        Every figure covers complaints received in the selected period.
      </p>
    </div>
  );
}

export default Reports;
