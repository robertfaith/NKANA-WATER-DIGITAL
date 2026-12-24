import { useState, type FormEvent } from "react";
import { IoCheckmarkCircleOutline } from "react-icons/io5";

import type { Complaint, Staff } from "../../types/complaints";
import { getInitials } from "../../utils/complaintHelpers";

const MAX_NOTE = 200;

interface AssignmentPanelProps {
  complaint: Complaint;
  staff: Staff[];
  /** Active (unresolved) complaints per staff id. */
  workload: Record<string, number>;
  onAssign: (staffId: string, note: string) => void;
}

function AssignmentPanel({ complaint, staff, workload, onAssign }: AssignmentPanelProps) {
  const [staffId, setStaffId] = useState("");
  const [note, setNote] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const current = staff.find((member) => member.id === complaint.assignedToId);
  const resolved = complaint.status === "Resolved";
  const canSubmit = !resolved && staffId !== "" && staffId !== complaint.assignedToId;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    const chosen = staff.find((member) => member.id === staffId);
    onAssign(staffId, note);

    setConfirmation(`${current ? "Reassigned" : "Assigned"} to ${chosen?.name}.`);
    setStaffId("");
    setNote("");
  };

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-semibold text-[#102F46]">Assignment</h2>

      {/* Current assignee */}
      <div className="mt-4 rounded-xl bg-[#F7F9FB] p-4">
        {current ? (
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#087E9A] text-sm font-bold text-white">
              {getInitials(current.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#102F46]">{current.name}</p>
              <p className="truncate text-xs text-[#6F7F8A]">
                {current.role} · {current.department}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm font-medium text-[#B4540A]">
            Nobody is working on this complaint yet.
          </p>
        )}
      </div>

      {resolved ? (
        <p className="mt-5 text-sm text-[#5F6F7B]">
          This complaint is resolved, so it can no longer be reassigned.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="assignee"
              className="mb-2 block text-sm font-semibold text-[#263F51]"
            >
              {current ? "Reassign to" : "Assign to"}
            </label>
            <select
              id="assignee"
              value={staffId}
              onChange={(event) => {
                setStaffId(event.target.value);
                setConfirmation(null);
              }}
              className="h-12 w-full rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm text-[#18384D] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
            >
              <option value="">Select a staff member</option>
              {staff.map((member) => (
                <option
                  key={member.id}
                  value={member.id}
                  disabled={member.id === complaint.assignedToId || member.active === false}
                >
                  {member.name} · {member.department} ({workload[member.id] ?? 0} active)
                  {member.active === false ? " · inactive" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="assignment-note"
              className="mb-2 block text-sm font-semibold text-[#263F51]"
            >
              Note
              <span className="ml-2 text-xs font-normal text-[#6F7F8A]">Optional</span>
            </label>
            <textarea
              id="assignment-note"
              rows={3}
              maxLength={MAX_NOTE}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Instructions for the person taking this on"
              className="w-full resize-y rounded-lg border border-[#C9D6DE] bg-white px-3 py-2.5 text-sm leading-6 text-[#18384D] outline-none transition placeholder:text-[#7F8E99] focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
            />
            <p className="mt-1 text-right text-xs text-[#6F7F8A]">
              {note.length}/{MAX_NOTE}
            </p>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="h-12 w-full rounded-lg bg-[#087E9A] text-sm font-bold text-white shadow-sm transition hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {current ? "Reassign complaint" : "Assign complaint"}
          </button>
        </form>
      )}

      <div role="status" aria-live="polite">
        {confirmation && (
          <p className="mt-4 flex items-center gap-2 rounded-lg bg-[#E4F5EC] px-4 py-3 text-sm text-[#17724A]">
            <IoCheckmarkCircleOutline size={18} aria-hidden="true" />
            {confirmation}
          </p>
        )}
      </div>

      <p className="mt-5 text-xs leading-5 text-[#6F7F8A]">
        Assignments are kept in memory for now and reset when the page is refreshed.
      </p>
    </section>
  );
}

export default AssignmentPanel;
