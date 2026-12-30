import { roleLabels } from "../../config/sidebarConfig";
import type { Staff } from "../../types/complaints";
import { getInitials } from "../../utils/complaintHelpers";

interface StaffTableProps {
  members: Staff[];
  /** Active (unresolved) complaints per staff id. */
  workload: Record<string, number>;
  canManage: boolean;
  /** Left out for everyone except system administrators. */
  onRole?: (member: Staff) => void;
  onLogin?: (member: Staff) => void;
  /** The person who is signed in. They cannot change their own role. */
  myId: string;
  onEdit: (member: Staff) => void;
  onDeactivate: (member: Staff) => void;
  onActivate: (member: Staff) => void;
}

const actionButton =
  "rounded-md border px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]";

function StaffTable({ members, workload, canManage, myId, onRole, onLogin, onEdit, onDeactivate, onActivate }: StaffTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-4 py-3">Staff member</th>
              <th scope="col" className="px-4 py-3">Role in the system</th>
              <th scope="col" className="px-4 py-3">Department</th>
              <th scope="col" className="px-4 py-3">Open work</th>
              <th scope="col" className="px-4 py-3">Status</th>
              {canManage && <th scope="col" className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {members.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-[#6F7F8A]">
                  No staff members match your filters.
                </td>
              </tr>
            )}

            {members.map((member) => {
              const active = member.active !== false;

              return (
                <tr key={member.id} className={`hover:bg-[#F9FBFC] ${active ? "" : "bg-[#FAFBFC]"}`}>
                  <td className="px-4 py-4">
                    <span className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          active ? "bg-[#DDF3F7] text-[#066780]" : "bg-[#EEF2F5] text-[#6F7F8A]"
                        }`}
                        aria-hidden="true"
                      >
                        {getInitials(member.name)}
                      </span>
                      <span>
                        <span className="block font-semibold text-[#102F46]">{member.name}</span>
                        <span className="block text-xs text-[#5F6F7B]">{member.role}</span>
                        <span className="block text-xs text-[#5F6F7B]">{member.email}</span>
                      </span>
                    </span>
                  </td>

                  <td className="px-4 py-4 text-[#4F6270]">
                    <span className="block whitespace-nowrap font-medium text-[#102F46]">
                      {member.loginRole ? roleLabels[member.loginRole] : "None"}
                    </span>
                    {(member.branch || !member.canSignIn) && (
                      <span className="block text-xs text-[#5F6F7B]">
                        {[member.branch, member.canSignIn ? "" : "No login yet"].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-[#4F6270]">{member.department}</td>
                  <td className="px-4 py-4 font-semibold text-[#102F46]">{workload[member.id] ?? 0}</td>

                  <td className="px-4 py-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        active ? "bg-[#E4F5EC] text-[#17724A]" : "bg-[#EEF2F5] text-[#4F6270]"
                      }`}
                    >
                      {active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  {canManage && <td className="px-4 py-4">
                    <div className="ml-auto grid w-max grid-cols-2 gap-2">
                      {onRole && member.id !== myId && (
                        <button
                          type="button"
                          onClick={() => onRole(member)}
                          aria-label={`Change role of ${member.name}`}
                          className={`${actionButton} whitespace-nowrap border-[#C9D6DE] text-[#0B3B9C] hover:border-[#0B3B9C] hover:bg-[#F0F5FD]`}
                        >
                          Change role
                        </button>
                      )}
                      {onLogin && member.id !== myId && active && (
                        <button
                          type="button"
                          onClick={() => onLogin(member)}
                          aria-label={member.canSignIn ? `Reset password of ${member.name}` : `Create login for ${member.name}`}
                          className={`${actionButton} whitespace-nowrap border-[#C9D6DE] text-[#0B3B9C] hover:border-[#0B3B9C] hover:bg-[#F0F5FD]`}
                        >
                          {member.canSignIn ? "Reset password" : "Create login"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(member)}
                        aria-label={`Edit ${member.name}`}
                        className={`${actionButton} border-[#C9D6DE] text-[#087E9A] hover:border-[#087E9A] hover:bg-[#F0FAFC]`}
                      >
                        Edit
                      </button>

                      {active ? (
                        <button
                          type="button"
                          onClick={() => onDeactivate(member)}
                          aria-label={`Deactivate ${member.name}`}
                          className={`${actionButton} border-[#C9D6DE] text-[#9B2C20] hover:border-[#C0392B] hover:bg-[#FDF3F1]`}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onActivate(member)}
                          aria-label={`Reactivate ${member.name}`}
                          className={`${actionButton} border-[#C9D6DE] text-[#17724A] hover:border-[#1E8E5A] hover:bg-[#F2FAF6]`}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-[#E4EBF0] px-4 py-3 text-sm text-[#5F6F7B]">
        Showing {members.length} {members.length === 1 ? "staff member" : "staff members"}
      </p>
    </section>
  );
}

export default StaffTable;
