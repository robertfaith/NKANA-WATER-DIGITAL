import { useEffect, useMemo, useState } from "react";
import { IoCheckmarkCircleOutline } from "react-icons/io5";

import PageBanner from "../../components/layout/PageBanner";
import ConfirmDeactivateDialog from "../../components/staff/ConfirmDeactivateDialog";
import LoginDialog from "../../components/staff/LoginDialog";
import RoleDialog from "../../components/staff/RoleDialog";
import StaffFormDialog from "../../components/staff/StaffFormDialog";
import StaffSummary from "../../components/staff/StaffSummary";
import StaffTable from "../../components/staff/StaffTable";
import StaffToolbar, {
  type ActiveFilter,
  type DepartmentFilter,
} from "../../components/staff/StaffToolbar";

import { useComplaints } from "../../data/complaintsStore";
import {
  addStaff,
  setStaffActive,
  setStaffRole,
  updateStaff,
  useStaff,
  type StaffInput,
} from "../../data/staffStore";
import { roleLabels } from "../../config/sidebarConfig";
import { staffManagers } from "../../config/approvers";
import { useAuth } from "../../context/AuthContext";
import type { Staff } from "../../types/complaints";

import bannerImage from "../../assets/slide45.jfif";

type DialogState =
  | { type: "add" }
  | { type: "edit"; member: Staff }
  | { type: "login"; member: Staff }
  | { type: "role"; member: Staff }
  | { type: "deactivate"; member: Staff }
  | null;

function StaffManagement() {
  const { user } = useAuth();
  const isAdmin = user?.userRole === "SYSTEM_ADMIN";
  const canManage = user !== null && staffManagers.includes(user.userRole);
  const members = useStaff();
  const complaints = useComplaints();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState<DepartmentFilter>("All");
  const [status, setStatus] = useState<ActiveFilter>("All");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Hide the confirmation message after a few seconds
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Active (unresolved) complaints per staff member
  const workload = useMemo(
    () =>
      complaints.reduce<Record<string, number>>((result, complaint) => {
        if (complaint.assignedToId && complaint.status !== "Resolved") {
          result[complaint.assignedToId] = (result[complaint.assignedToId] ?? 0) + 1;
        }
        return result;
      }, {}),
    [complaints]
  );

  const activeMembers = members.filter((member) => member.active !== false);
  const activeLoad = activeMembers.reduce((sum, member) => sum + (workload[member.id] ?? 0), 0);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members
      .filter((member) => {
        const isActive = member.active !== false;
        if (status === "Active" && !isActive) return false;
        if (status === "Inactive" && isActive) return false;
        if (department !== "All" && member.department !== department) return false;
        if (!query) return true;

        return [member.name, member.role, member.email ?? ""].some((value) =>
          value.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [members, search, department, status]);

  const handleSave = async (input: StaffInput) => {
    if (dialog?.type === "edit") {
      if (!(await updateStaff(dialog.member.id, input))) return;
      setNotice(`Saved changes to ${input.name}.`);
    } else {
      if (!(await addStaff(input))) return;
      setNotice(`Added ${input.name}. ${isAdmin ? "Next, change their role if needed and create a login." : "A system administrator can create their login."}`);
    }
    setDialog(null);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Staff Management"
        subtitle="Manage the people who handle customer complaints"
        image={bannerImage}
      />

      <StaffSummary
        total={members.length}
        active={activeMembers.length}
        inactive={members.length - activeMembers.length}
        averageWorkload={activeMembers.length === 0 ? 0 : activeLoad / activeMembers.length}
      />

      <div className="space-y-4">
        <StaffToolbar
          search={search}
          onSearchChange={setSearch}
          department={department}
          onDepartmentChange={setDepartment}
          status={status}
          onStatusChange={setStatus}
          onAdd={canManage ? () => setDialog({ type: "add" }) : undefined}
        />

        <div role="status" aria-live="polite">
          {notice && (
            <p className="flex items-center gap-2 rounded-xl bg-[#E4F5EC] px-4 py-3 text-sm text-[#17724A]">
              <IoCheckmarkCircleOutline size={18} aria-hidden="true" />
              {notice}
            </p>
          )}
        </div>

        <StaffTable
          members={visible}
          canManage={canManage}
          myId={user?.staffRecordId ?? ""}
          onLogin={isAdmin ? (member) => setDialog({ type: "login", member }) : undefined}
          onRole={isAdmin ? (member) => setDialog({ type: "role", member }) : undefined}
          workload={workload}
          onEdit={(member) => setDialog({ type: "edit", member })}
          onDeactivate={(member) => setDialog({ type: "deactivate", member })}
          onActivate={async (member) => {
            if (await setStaffActive(member.id, true)) setNotice(`Reactivated ${member.name}.`);
          }}
        />
      </div>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <StaffFormDialog
          mode={dialog.type}
          initial={dialog.type === "edit" ? dialog.member : undefined}
          others={members.filter(
            (member) => dialog.type !== "edit" || member.id !== dialog.member.id
          )}
          onSubmit={handleSave}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "login" && <LoginDialog member={dialog.member} onClose={() => setDialog(null)} />}

      {dialog?.type === "role" && (
        <RoleDialog
          member={dialog.member}
          onSave={async (role, branch) => {
            const saved = await setStaffRole(dialog.member.id, role, branch);
            if (saved) {
              setNotice(`${dialog.member.name} is now ${roleLabels[role]}${branch ? `, ${branch}` : ""}.`);
              setDialog(null);
            }
            return saved;
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "deactivate" && (
        <ConfirmDeactivateDialog
          member={dialog.member}
          activeComplaints={workload[dialog.member.id] ?? 0}
          onConfirm={async () => {
            if (await setStaffActive(dialog.member.id, false)) setNotice(`Deactivated ${dialog.member.name}.`);
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

export default StaffManagement;
