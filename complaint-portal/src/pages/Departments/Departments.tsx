import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IoPersonAddOutline } from "react-icons/io5";

import PageBanner from "../../components/layout/PageBanner";
import DepartmentCard from "../../components/departments/DepartmentCard";
import DepartmentDetails from "../../components/departments/DepartmentDetails";

import { useStaff } from "../../data/staffStore";
import { useComplaints } from "../../data/complaintsStore";
import { departments } from "../../data/departmentsData";
import type { Department } from "../../types/complaints";
import { buildDepartmentStats, countUnassignedActive } from "../../utils/departmentStats";

import bannerImage from "../../assets/slide45.jfif";

function Departments() {
  const allComplaints = useComplaints();
  const staff = useStaff();
  const [selected, setSelected] = useState<Department>(departments[0].name);

  const stats = useMemo(
    () =>
      buildDepartmentStats(
        allComplaints,
        staff,
        departments.map((department) => department.name)
      ),
    [allComplaints, staff]
  );

  const unassigned = countUnassignedActive(allComplaints);
  const selectedStats =
    stats.find((item) => item.department === selected) ?? stats[0];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Departments"
        subtitle="See who is handling complaints in each department and how they are progressing"
        image={bannerImage}
      />

      {unassigned > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5D9B8] bg-[#FEF6EC] px-5 py-4"
        >
          <p className="flex items-center gap-3 text-sm text-[#8A3F05]">
            <IoPersonAddOutline size={20} aria-hidden="true" />
            <span>
              <strong>{unassigned}</strong> active{" "}
              {unassigned === 1 ? "complaint has" : "complaints have"} not been assigned to
              anyone, so {unassigned === 1 ? "it isn't" : "they aren't"} counted in any
              department below.
            </span>
          </p>

          <Link
            to="/unassigned-complaints"
            className="rounded-lg bg-[#B4540A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8A3F05] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E07B24]/30"
          >
            Assign complaints
          </Link>
        </div>
      )}

      <section aria-label="Departments" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {departments.map((info) => {
          const departmentStats = stats.find((item) => item.department === info.name);
          if (!departmentStats) return null;

          return (
            <DepartmentCard
              key={info.name}
              info={info}
              stats={departmentStats}
              selected={selected === info.name}
              onSelect={() => setSelected(info.name)}
            />
          );
        })}
      </section>

      <DepartmentDetails stats={selectedStats} />
    </div>
  );
}

export default Departments;
