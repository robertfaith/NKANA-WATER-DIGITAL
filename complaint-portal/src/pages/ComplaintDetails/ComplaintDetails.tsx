import { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { IoArrowBackOutline, IoChevronForwardOutline } from "react-icons/io5";

import AssignmentPanel from "../../components/complaintDetails/AssignmentPanel";
import ComplaintSummary from "../../components/complaintDetails/ComplaintSummary";
import DuplicatesPanel from "../../components/complaintDetails/DuplicatesPanel";
import PhotosPanel from "../../components/complaintDetails/PhotosPanel";
import CustomerPanel from "../../components/complaintDetails/CustomerPanel";
import DelayPanel from "../../components/complaintDetails/DelayPanel";
import WorkPanel from "../../components/complaintDetails/WorkPanel";
import ProgressTracker from "../../components/complaintDetails/ProgressTracker";

import { assigners } from "../../config/approvers";
import { useAuth } from "../../context/AuthContext";
import { useStaff } from "../../data/staffStore";
import { assignComplaint, useComplaint, useComplaints } from "../../data/complaintsStore";

function ComplaintDetails() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { user } = useAuth();
  const staff = useStaff();
  const origin = location.state as { from?: string; label?: string } | null;
  const backTo = origin?.from ?? "/complaints";
  const backLabel = origin?.label ?? (backTo === "/assigned-to-me" ? "Assigned to Me" : "Complaints");
  const complaint = useComplaint(id);
  const all = useComplaints();

  const workload = useMemo(
    () =>
      all.reduce<Record<string, number>>((result, item) => {
        if (item.assignedToId && item.status !== "Resolved") {
          result[item.assignedToId] = (result[item.assignedToId] ?? 0) + 1;
        }
        return result;
      }, {}),
    [all]
  );

  const breadcrumb = (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-sm text-[#6F7F8A]">
        <li>
          <Link
            to={backTo}
            className="rounded font-medium text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
          >
            {backLabel}
          </Link>
        </li>
        <IoChevronForwardOutline size={14} aria-hidden="true" />
        <li aria-current="page" className="text-[#263F51]">
          {complaint?.reference ?? "Not found"}
        </li>
      </ol>
    </nav>
  );

  if (!complaint) {
    return (
      <div className="space-y-6 p-4 sm:p-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
        >
          <IoArrowBackOutline size={18} aria-hidden="true" />
          Back to {backLabel}
        </Link>
        {breadcrumb}
        <section className="rounded-2xl border border-[#E4EBF0] bg-white p-10 text-center shadow-sm">
          <h1 className="text-lg font-bold text-[#102F46]">Complaint not found</h1>
          <p className="mt-2 text-sm text-[#5F6F7B]">
            It may have been removed, or the link is incorrect.
          </p>
          <Link
            to="/complaints"
            className="mt-6 inline-flex h-11 items-center rounded-lg bg-[#087E9A] px-6 text-sm font-bold text-white hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30"
          >
            Back to all complaints
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <Link
        to={backTo}
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
      >
        <IoArrowBackOutline size={18} aria-hidden="true" />
        Back to {backLabel}
      </Link>
      {breadcrumb}

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <ComplaintSummary complaint={complaint} />
          <PhotosPanel complaint={complaint} />
          <ProgressTracker complaint={complaint} />
        </div>

        <div className="space-y-6">
          <DuplicatesPanel complaint={complaint} />
          <DelayPanel key={`delay-${complaint.id}`} complaint={complaint} />
          <WorkPanel key={`work-${complaint.id}`} complaint={complaint} />
          {user !== null && assigners.includes(user.userRole) && (
          <AssignmentPanel
            key={complaint.id}
            complaint={complaint}
            staff={staff}
            workload={workload}
            onAssign={(staffId, note) => assignComplaint(complaint.id, staffId, note)}
          />
          )}
          <CustomerPanel complaint={complaint} />
        </div>
      </div>
    </div>
  );
}

export default ComplaintDetails;
